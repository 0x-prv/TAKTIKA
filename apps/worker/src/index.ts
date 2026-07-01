import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import axios from "axios";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const TXLINE_BASE_URL = "https://txline.txodds.com";
const API_TOKEN = process.env.TXLINE_API_TOKEN!;
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const GROQ_API_KEY = process.env.GROQ_API_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function getJWT(): Promise<string> {
  const { data } = await axios.post(`${TXLINE_BASE_URL}/auth/guest/start`);
  return data.token;
}

async function getCommentary(event: {
  homeTeam: string;
  awayTeam: string;
  eventType: string;
  minute: number;
  homeScore: number;
  awayScore: number;
  oddsHomeBefore?: number;
  oddsHomeAfter?: number;
}): Promise<string> {
  try {
    const prompt = `Match: ${event.homeTeam} vs ${event.awayTeam}
Minute: ${event.minute}'
Event: ${event.eventType}
Score: ${event.homeScore}-${event.awayScore}
${event.oddsHomeBefore ? `Odds before: ${event.homeTeam} ${event.oddsHomeBefore} → after: ${event.oddsHomeAfter}` : ""}

Give a sharp 2-sentence pundit take on what just happened and what it means for the match.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are TAKTIKA, a sharp football pundit. Be concise, insightful, max 2 sentences. Speak like a pundit, not a robot.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 100,
      }),
    });

    const data = await response.json() as any;
    return data.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    console.error("Groq error:", err);
    return "";
  }
}

// ─── Auto-sync fixtures from TxLINE ──────────────────────────────────────────
async function syncFixtures() {
  try {
    console.log('🔄 Syncing fixtures from TxLINE...')
    const jwt = await getJWT()

    const res = await fetch(`${TXLINE_BASE_URL}/api/fixtures/snapshot`, {
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Api-Token': API_TOKEN,
        'Content-Type': 'application/json',
      }
    })

    if (!res.ok) {
      console.error('❌ Fixtures sync failed:', res.status)
      return
    }

    const fixtures = await res.json() as any[]
    if (!Array.isArray(fixtures) || fixtures.length === 0) return

    console.log(`📦 Got ${fixtures.length} fixtures from TxLINE`)

    const now = Date.now()

    for (const f of fixtures) {
      const fixtureId = f.FixtureId
      const startTime = new Date(f.StartTime).toISOString()
      const startMs = f.StartTime
      const competition = f.Competition ?? 'World Cup 2026'

      // Determine status based on StartTime
      const twoHoursAgo = now - (2 * 60 * 60 * 1000)
      const existingStatus = startMs < twoHoursAgo ? 'finished' : startMs <= now ? 'inprogress' : 'prematch'

      await supabase.from('matches').upsert({
        fixture_id: fixtureId,
        home_team: f.Participant1,
        away_team: f.Participant2,
        start_time: startTime,
        status: existingStatus,
        home_score: 0,
        away_score: 0,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'fixture_id',
        ignoreDuplicates: false,
      })
    }

    console.log(`✅ Fixtures synced — ${fixtures.length} matches`)
  } catch (err) {
    console.error('❌ syncFixtures error:', err)
  }
}

// ─── Auto-status cleanup ──────────────────────────────────────────────────────
async function autoStatusCleanup() {
  try {
    console.log('🧹 Running auto-status cleanup...')
    const now = new Date()
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)

    // Mark as finished if start_time > 2 hours ago and still prematch/inprogress
    const { data: staleMatches } = await supabase
      .from('matches')
      .select('fixture_id, home_team, away_team, status, start_time')
      .lt('start_time', twoHoursAgo.toISOString())
      .in('status', ['prematch', 'inprogress'])

    if (staleMatches && staleMatches.length > 0) {
      console.log(`🔧 Found ${staleMatches.length} stale matches to mark as finished`)
      for (const match of staleMatches) {
        await supabase
          .from('matches')
          .update({ status: 'finished', updated_at: new Date().toISOString() })
          .eq('fixture_id', match.fixture_id)
        console.log(`✅ Marked finished: ${match.home_team} vs ${match.away_team}`)
      }
    }

    // Archive (delete) matches finished more than 2 days ago
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
    const { data: oldMatches } = await supabase
      .from('matches')
      .select('fixture_id, home_team, away_team, start_time')
      .eq('status', 'finished')
      .lt('start_time', twoDaysAgo.toISOString())

    if (oldMatches && oldMatches.length > 0) {
      console.log(`🗑️ Archiving ${oldMatches.length} old finished matches`)
      for (const match of oldMatches) {
        // Delete events first
        await supabase
          .from('match_events')
          .delete()
          .eq('fixture_id', match.fixture_id)
        // Delete match
        await supabase
          .from('matches')
          .delete()
          .eq('fixture_id', match.fixture_id)
        console.log(`🗑️ Archived: ${match.home_team} vs ${match.away_team}`)
      }
    }

    console.log('✅ Auto-status cleanup done')
  } catch (err) {
    console.error('❌ autoStatusCleanup error:', err)
  }
}

// ─── Process Score Event ──────────────────────────────────────────────────────
async function processScoreEvent(raw: any) {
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
  } catch (err) {
    console.error("processScoreEvent error:", err);
  }
}

// ─── Process Odds Event ───────────────────────────────────────────────────────
async function processOddsEvent(raw: any) {
  try {
    const fixtureId = raw.fixtureId ?? raw.fixture_id ?? raw.FixtureId;
    const priceNames: string[] = raw.priceNames ?? raw.price_names ?? [];
    const prices: number[] = raw.prices ?? [];

    const homeIdx = priceNames.findIndex((n: string) => n === "1");
    const drawIdx = priceNames.findIndex((n: string) => n === "X");
    const awayIdx = priceNames.findIndex((n: string) => n === "2");

    if (homeIdx === -1) return;

    const oddsHome = prices[homeIdx] / 1000;
    const oddsDraw = prices[drawIdx] / 1000;
    const oddsAway = prices[awayIdx] / 1000;

    const { data: match } = await supabase
      .from("matches")
      .select("current_odds_home, current_odds_draw, current_odds_away, home_team, away_team, home_score, away_score, minute")
      .eq("fixture_id", fixtureId)
      .single();

    if (!match) return;

    const prevHome = match.current_odds_home ?? 0;
    const shift = Math.abs(oddsHome - prevHome);
    if (shift < 0.1) return;

    console.log(`📊 [${fixtureId}] Odds shift: ${match.home_team} ${prevHome} → ${oddsHome}`);

    await supabase.from("matches").update({
      current_odds_home: oddsHome,
      current_odds_draw: oddsDraw,
      current_odds_away: oddsAway,
      updated_at: new Date().toISOString(),
    }).eq("fixture_id", fixtureId);

    if (shift >= 0.2) {
      const { data: insertedEvent } = await supabase.from("match_events").insert({
        fixture_id: fixtureId,
        event_type: "odds_shift",
        home_team: match.home_team,
        away_team: match.away_team,
        home_score: match.home_score,
        away_score: match.away_score,
        minute: match.minute,
        odds_home_before: prevHome,
        odds_draw_before: match.current_odds_draw,
        odds_away_before: match.current_odds_away,
        odds_home_after: oddsHome,
        odds_draw_after: oddsDraw,
        odds_away_after: oddsAway,
        description: `📊 Odds shift: ${match.home_team} ${prevHome} → ${oddsHome} (${match.minute}')`,
        raw_payload: raw,
      }).select().single();

      if (insertedEvent) {
        getCommentary({
          homeTeam: match.home_team,
          awayTeam: match.away_team,
          eventType: "odds_shift",
          minute: match.minute,
          homeScore: match.home_score,
          awayScore: match.away_score,
          oddsHomeBefore: prevHome,
          oddsHomeAfter: oddsHome,
        }).then(async (commentary) => {
          if (commentary) {
            await supabase
              .from("match_events")
              .update({ ai_commentary: commentary })
              .eq("id", insertedEvent.id);
          }
        });
      }
    }
  } catch (err) {
    console.error("processOddsEvent error:", err);
  }
}

// ─── SSE Stream ───────────────────────────────────────────────────────────────
async function connectStream(endpoint: string, handler: (data: any) => void) {
  const url = `${TXLINE_BASE_URL}/api/${endpoint}/stream`;
  console.log(`🔌 Connecting to ${url}...`);

  const connect = async () => {
    try {
      const jwt = await getJWT();
      console.log(`🔐 Fresh JWT obtained for ${endpoint}`);

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${jwt}`,
          "X-Api-Token": API_TOKEN,
          Accept: "text/event-stream",
          "Cache-Control": "no-cache",
        },
      });

      if (!response.ok) {
        throw new Error(`Stream failed: ${response.status}`);
      }

      console.log(`✅ Connected to ${endpoint} stream`);
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data:")) {
            const jsonStr = line.slice(5).trim();
            if (jsonStr && jsonStr !== "[DONE]") {
              try {
                const data = JSON.parse(jsonStr);
                handler(data);
              } catch {
                // ignore parse errors
              }
            }
          }
        }
      }
    } catch (err) {
      console.error(`❌ ${endpoint} stream error:`, err);
    }

    console.log(`🔄 Reconnecting ${endpoint} in 5s...`);
    setTimeout(() => connect(), 5000);
  };

  connect();
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🚀 TAKTIKA Autonomous Agent Starting...\n");

  if (!API_TOKEN) throw new Error("Missing TXLINE_API_TOKEN");
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("Missing Supabase credentials");

  console.log("✅ All credentials loaded\n");

  // Initial sync on startup
  await syncFixtures()
  await autoStatusCleanup()

  // Connect live streams
  connectStream("scores", processScoreEvent);
  connectStream("odds", processOddsEvent);

  // Auto-sync fixtures every 24 hours
  setInterval(async () => {
    await syncFixtures()
  }, 24 * 60 * 60 * 1000)

  // Auto-status cleanup every 30 minutes
  setInterval(async () => {
    await autoStatusCleanup()
  }, 30 * 60 * 1000)

  // Auto-sync scores every 5 minutes
  setInterval(async () => {
    console.log('🔄 Auto-syncing scores...')
    const { data: matches } = await supabase
      .from('matches')
      .select('fixture_id, home_team, away_team, status')
      .in('status', ['inprogress', 'prematch'])

    if (!matches) return

    const jwt = await getJWT()

    for (const match of matches) {
      try {
        const res = await fetch(
          `${TXLINE_BASE_URL}/api/scores/snapshot/${match.fixture_id}`,
          {
            headers: {
              Authorization: `Bearer ${jwt}`,
              'X-Api-Token': API_TOKEN,
              'Content-Type': 'application/json',
            }
          }
        )
        if (!res.ok) continue

        const events = await res.json() as any[]
        if (!Array.isArray(events) || events.length === 0) continue

        const finalised = events.find((e: any) => e.Action === 'game_finalised')
        const withScore = events.filter((e: any) => e.Score?.Participant1?.Total?.Goals != null).pop()
        const liveEvent = events.find((e: any) => e.StatusId === 2 || e.Clock?.Running === true)

        const homeScore = withScore?.Score?.Participant1?.Total?.Goals ?? 0
        const awayScore = withScore?.Score?.Participant2?.Total?.Goals ?? 0
        const isFinished = !!finalised
        const isLive = !isFinished && !!liveEvent
        const status = isFinished ? 'finished' : isLive ? 'inprogress' : match.status

        await supabase.from('matches').update({
          home_score: homeScore,
          away_score: awayScore,
          status,
          updated_at: new Date().toISOString(),
        }).eq('fixture_id', match.fixture_id)

      } catch (err) {
        // silent fail
      }
    }
    console.log('✅ Auto-sync scores done')
  }, 5 * 60 * 1000)

  console.log("📡 Autonomous agent running — streams connected, timers active\n");
}

main().catch((err) => {
  console.error("❌ Agent failed:", err.message);
  process.exit(1);
});