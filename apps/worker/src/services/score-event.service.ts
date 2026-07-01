import { supabase } from "../lib/supabase";
import { getCommentary } from "../lib/groq";
import { generateAndSaveInsights } from "./insights.service";

export async function processScoreEvent(raw: any) {
  try {
    const hasGameState = raw.StatusId != null || raw.Clock != null;
    if (!hasGameState) return;

    const fixtureId = raw.fixtureId ?? raw.fixture_id ?? raw.FixtureId;
    const gameState = raw.gameState ?? raw.game_state ?? raw.GameState ?? "";
    const statusId = raw.StatusId ?? raw.statusId;
    const clockRunning = raw.Clock?.Running ?? raw.clock?.running ?? false;
    const clockSeconds = raw.Clock?.Seconds ?? raw.clock?.seconds ?? 0;
    const minute = raw.elapsedTime ?? raw.elapsed_time ?? Math.floor(clockSeconds / 60);

    const stats = raw.stats ?? raw.Stats ?? [];
    let homeScore = 0;
    let awayScore = 0;

    if (Array.isArray(stats)) {
      for (const stat of stats) {
        if (stat.key === 1) homeScore = stat.value;
        if (stat.key === 2) awayScore = stat.value;
      }
    }

    const scoreObj = raw.Score ?? raw.score;
    if (scoreObj?.Participant1?.Total?.Goals != null) {
      homeScore = scoreObj.Participant1.Total.Goals;
    }
    if (scoreObj?.Participant2?.Total?.Goals != null) {
      awayScore = scoreObj.Participant2.Total.Goals;
    }

    const isFinished = statusId === 3 || gameState === "F" || raw.Action === "game_finalised";
    const isLive = !isFinished && (statusId === 2 || clockRunning === true);

    let eventType = "state_change";
    if (raw.eventType === "goal" || raw.event_type === "goal" || raw.Action === "goal") eventType = "goal";
    else if (raw.eventType === "yellowCard" || raw.event_type === "yellow_card" || raw.Action === "yellow_card") eventType = "card";
    else if (raw.eventType === "redCard" || raw.event_type === "red_card" || raw.Action === "red_card") eventType = "card";
    else if (raw.Action === "kickoff") eventType = "kickoff";

    const { data: match } = await supabase
      .from("matches")
      .select("home_team, away_team, home_score, away_score, status")
      .eq("fixture_id", fixtureId)
      .single();

    if (!match) return;

    const homeTeam = match.home_team;
    const awayTeam = match.away_team;
    const prevHomeScore = match.home_score ?? 0;
    const prevAwayScore = match.away_score ?? 0;
    const prevStatus = match.status ?? "prematch";

    const scoreChanged = homeScore !== prevHomeScore || awayScore !== prevAwayScore;

    let newStatus = isFinished ? "finished" : isLive ? "inprogress" : prevStatus;
    if (prevStatus === "finished") newStatus = "finished";
    else if (prevStatus === "inprogress" && newStatus === "prematch") newStatus = "inprogress";

    const statusChanged = newStatus !== prevStatus;

    if (eventType === "state_change") {
      if (isFinished && prevStatus !== "finished") eventType = "fulltime";
      else if (gameState === "H") eventType = "halftime";
      else if (scoreChanged) eventType = "goal";
      else if (!statusChanged) return;
    }

    console.log(`⚽ [${fixtureId}] ${homeTeam} ${homeScore}-${awayScore} ${awayTeam} (${minute}') [${eventType}] status=${newStatus}`);

    await supabase.from("matches").upsert({
      fixture_id: fixtureId,
      home_score: homeScore,
      away_score: awayScore,
      minute,
      status: newStatus,
      updated_at: new Date().toISOString(),
    }, { onConflict: "fixture_id" });

    const description = eventType === "goal"
      ? `GOAL! ${homeTeam} ${homeScore}-${awayScore} ${awayTeam} (${minute}')`
      : eventType === "card"
      ? `Card shown at ${minute}' — ${homeTeam} vs ${awayTeam}`
      : eventType === "kickoff"
      ? `Match kicks off! ${homeTeam} vs ${awayTeam}`
      : eventType === "halftime"
      ? `Half time — ${homeTeam} ${homeScore}-${awayScore} ${awayTeam}`
      : eventType === "fulltime"
      ? `Full Time — ${homeTeam} ${homeScore}-${awayScore} ${awayTeam}`
      : `${eventType} at ${minute}'`;

    const { data: insertedEvent } = await supabase.from("match_events").insert({
      fixture_id: fixtureId,
      event_type: eventType,
      home_team: homeTeam,
      away_team: awayTeam,
      home_score: homeScore,
      away_score: awayScore,
      minute,
      description,
      raw_payload: raw,
    }).select().single();

    if (insertedEvent && (scoreChanged || ['goal', 'card', 'kickoff', 'halftime', 'fulltime'].includes(eventType))) {
      getCommentary({
        homeTeam,
        awayTeam,
        eventType,
        minute,
        homeScore,
        awayScore,
      }).then(async (commentary) => {
        if (commentary) {
          await supabase
            .from("match_events")
            .update({ ai_commentary: commentary })
            .eq("id", insertedEvent.id);
          console.log(`🤖 Commentary saved for event ${insertedEvent.id}`);
        }
      });
    }

    const isRedCard = raw.eventType === "redCard" || raw.event_type === "red_card" || raw.Action === "red_card";
    const isSignificantForInsights = scoreChanged || isRedCard || ['goal', 'kickoff', 'halftime', 'fulltime'].includes(eventType);

    if (insertedEvent && isSignificantForInsights) {
      generateAndSaveInsights({
        fixtureId,
        homeTeam,
        awayTeam,
        minute,
        homeScore,
        awayScore,
      });
    }
  } catch (err) {
    console.error("processScoreEvent error:", err);
  }
}