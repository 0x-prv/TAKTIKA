import { supabase } from "../lib/supabase";
import { getCommentary } from "../lib/groq";
import { generateAndSaveInsights } from "./insights.service";
import { logAgentEvent, AgentActionType } from "../lib/agentLog";

async function processLineupData(raw: any, fixtureId: number) {
  const lineups = raw.Lineups ?? raw.lineups;
  if (!lineups || !Array.isArray(lineups)) return;

  console.log("🔍 RAW LINEUPS PAYLOAD:", JSON.stringify(lineups, null, 2));

  for (const teamEntry of lineups) {
    const players = teamEntry.lineups ?? teamEntry.Lineups ?? teamEntry.players ?? [];
    const teamSide =
      teamEntry.participantId === 1 || teamEntry.ParticipantId === 1 || teamEntry.team === "home"
        ? "home"
        : "away";

    for (const p of players) {
      const playerId = String(
        p.fixturePlayerId ?? p.FixturePlayerId ?? p.playerId ?? p.PlayerId ?? ""
      );
      const name =
        p.player?.preferredName ?? p.Player?.PreferredName ?? p.preferredName ?? p.PreferredName;

      if (!playerId || !name) continue;

      const { error } = await supabase.from("player_lineups").upsert({
        fixture_id: fixtureId,
        player_id: playerId,
        team: teamSide,
        name,
      }, { onConflict: "fixture_id,player_id" });

      if (error) console.error("player_lineups upsert error:", error);
    }
  }
}

async function processPlayerStats(raw: any, fixtureId: number) {
  const stats = raw.PlayerStats ?? raw.playerStats;
  if (!stats) return;

  const teams: Array<["home" | "away", any]> = [
    ["home", stats.Participant1 ?? stats.participant1],
    ["away", stats.Participant2 ?? stats.participant2],
  ];

  for (const [team, playerMap] of teams) {
    if (!playerMap) continue;

    for (const [playerId, s] of Object.entries(playerMap as Record<string, any>)) {
      const { error } = await supabase.from("player_match_stats").upsert({
        fixture_id: fixtureId,
        player_id: playerId,
        team,
        goals: s.goals ?? 0,
        yellow_cards: s.yellowCards ?? 0,
        red_cards: s.redCards ?? 0,
        updated_at: new Date().toISOString(),
      }, { onConflict: "fixture_id,player_id" });

      if (error) console.error("player_match_stats upsert error:", error);
    }
  }
}

export async function processScoreEvent(raw: any) {
  try {
    const fixtureId = raw.fixtureId ?? raw.fixture_id ?? raw.FixtureId;

    // Process Lineups/PlayerStats regardless of whether this event carries
    // game-state info — these can arrive on their own dedicated events,
    // separate from the Score/Clock/StatusId state-change events below.
    if (fixtureId) {
      processLineupData(raw, fixtureId).catch(err => console.error("lineup parse error:", err));
      processPlayerStats(raw, fixtureId).catch(err => console.error("player stats parse error:", err));
    }

    const hasGameState = raw.StatusId != null || raw.Clock != null;
    if (!hasGameState) return;

    const gameState = raw.gameState ?? raw.game_state ?? raw.GameState ?? "";
    const statusId = raw.StatusId ?? raw.statusId;
    const clockRunning = raw.Clock?.Running ?? raw.clock?.running ?? false;
    const clockSeconds = raw.Clock?.Seconds ?? raw.clock?.seconds ?? 0;
    const minute = raw.elapsedTime ?? raw.elapsed_time ?? Math.floor(clockSeconds / 60);

    // IMPORTANT: only trust an explicit Score object for goal counts.
    // The "Stats"/"stats" field on routine events (possession, throw_in, etc.)
    // is a stat-category map (e.g. shots, corners), NOT goals — and it's an
    // object like {"1":1,"2":0}, not an array, so treating it as a score
    // source produced false 0-0 resets on every non-goal event.
    let rawHomeScore: number | null = null;
    let rawAwayScore: number | null = null;

    const scoreObj = raw.Score ?? raw.score;
    if (scoreObj?.Participant1?.Total?.Goals != null) {
      rawHomeScore = scoreObj.Participant1.Total.Goals;
    }
    if (scoreObj?.Participant2?.Total?.Goals != null) {
      rawAwayScore = scoreObj.Participant2.Total.Goals;
    }

    const isFinished = statusId === 3 || gameState === "F" || raw.Action === "game_finalised";
    const isLive = !isFinished && (statusId === 2 || clockRunning === true);

    let eventType = "state_change";
    if (raw.eventType === "goal" || raw.event_type === "goal" || raw.Action === "goal") eventType = "goal";
    else if (raw.eventType === "yellowCard" || raw.event_type === "yellow_card" || raw.Action === "yellow_card") eventType = "yellow_card";
    else if (raw.eventType === "redCard" || raw.event_type === "red_card" || raw.Action === "red_card") eventType = "red_card";
    else if (raw.Action === "kickoff") eventType = "kickoff";

    const { data: match } = await supabase
      .from("matches")
      .select("home_team, away_team, home_score, away_score, status")
      .eq("fixture_id", fixtureId)
      .single();

    if (!match) return;

    const homeTeam = match.home_team;
    const awayTeam = match.away_team;
    const prevHomeScore: number = match.home_score ?? 0;
    const prevAwayScore: number = match.away_score ?? 0;
    const prevStatus = match.status ?? "prematch";

    // No genuine score data in this payload → carry forward the last known
    // score. This prevents routine events (possession, throw-ins, clock
    // adjustments) from ever being misread as score changes.
    const homeScore: number = rawHomeScore ?? prevHomeScore;
    const awayScore: number = rawAwayScore ?? prevAwayScore;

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

    const eventActionType: AgentActionType =
      eventType === "goal" ? "goal_detected" :
      (eventType === "yellow_card" || eventType === "red_card") ? "card_detected" :
      "score_event";

    logAgentEvent({
      actionType: eventActionType,
      title: eventType === "goal"
        ? `Goal detected: ${homeTeam} ${homeScore}-${awayScore} ${awayTeam}`
        : `${eventType.replace('_', ' ')} — ${homeTeam} vs ${awayTeam} (${minute}')`,
      detail: statusChanged
        ? `Match status changed: ${prevStatus} → ${newStatus}. Triggering insight regeneration.`
        : `Score/state update processed at minute ${minute}.`,
      status: eventType === "goal" ? "success" : eventType === "red_card" ? "warning" : "info",
      fixtureId,
    });

    const { error: matchUpsertError } = await supabase.from("matches").upsert({
      fixture_id: fixtureId,
      home_score: homeScore,
      away_score: awayScore,
      minute,
      status: newStatus,
      updated_at: new Date().toISOString(),
    }, { onConflict: "fixture_id" });

    if (matchUpsertError) {
      console.error("matches upsert error:", matchUpsertError);
    }

    const description = eventType === "goal"
      ? `GOAL! ${homeTeam} ${homeScore}-${awayScore} ${awayTeam} (${minute}')`
      : eventType === "yellow_card"
      ? `Yellow card shown at ${minute}' — ${homeTeam} vs ${awayTeam}`
      : eventType === "red_card"
      ? `Red card! ${minute}' — ${homeTeam} vs ${awayTeam}`
      : eventType === "kickoff"
      ? `Match kicks off! ${homeTeam} vs ${awayTeam}`
      : eventType === "halftime"
      ? `Half time — ${homeTeam} ${homeScore}-${awayScore} ${awayTeam}`
      : eventType === "fulltime"
      ? `Full Time — ${homeTeam} ${homeScore}-${awayScore} ${awayTeam}`
      : `${eventType} at ${minute}'`;

    const { data: insertedEvent, error: insertError } = await supabase.from("match_events").insert({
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

    if (insertError) {
      // Duplicate-key errors here are expected/harmless now: they mean the
      // exact same (fixture, eventType, score) combo was already recorded,
      // which is correct behavior for a genuinely repeated state.
      if (insertError.code !== "23505") {
        console.error("match_events insert error:", insertError);
      }
    }

    if (insertedEvent && (scoreChanged || ['goal', 'yellow_card', 'red_card', 'kickoff', 'halftime', 'fulltime'].includes(eventType))) {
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
          logAgentEvent({
            actionType: "commentary_generated",
            title: `AI commentary generated for ${homeTeam} vs ${awayTeam}`,
            detail: commentary,
            status: "success",
            fixtureId,
          });
        }
      });
    }

    const isRedCard = eventType === "red_card";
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