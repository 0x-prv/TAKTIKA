import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
import axios from "axios";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const TXLINE_BASE_URL = "https://txline.txodds.com";
const API_TOKEN = process.env.TXLINE_API_TOKEN!;
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function main() {
  console.log("🔄 Syncing scores from TxLINE...\n");

  const { data: jwtData } = await axios.post(`${TXLINE_BASE_URL}/auth/guest/start`);
  const headers = {
    Authorization: `Bearer ${jwtData.token}`,
    "X-Api-Token": API_TOKEN,
    "Content-Type": "application/json",
  };

  const { data: matches } = await supabase
    .from("matches")
    .select("fixture_id, home_team, away_team, status");

  if (!matches) return console.log("No matches found");

  for (const match of matches) {
    try {
      const res = await fetch(
        `${TXLINE_BASE_URL}/api/scores/snapshot/${match.fixture_id}`,
        { headers }
      );

      if (!res.ok) {
        console.log(`⚠️ No snapshot for ${match.home_team} vs ${match.away_team}`);
        continue;
      }

      const events = await res.json() as any[];
      if (!Array.isArray(events) || events.length === 0) {
        console.log(`⚠️ Empty for ${match.home_team} vs ${match.away_team}`);
        continue;
      }

      // Determine "finished" independently of whether the finalised event carries a Score payload
      const finalisedEvent = events.find((e: any) => e.Action === 'game_finalised');
      const isFinished = !!finalisedEvent;

      // Find the most recent event that actually carries score data
      const withScore = events.filter((e: any) =>
        e.Score?.Participant1?.Total?.Goals != null || e.Score?.Participant2?.Total?.Goals != null
      ).pop();

      // Prefer the finalised event's score if it has one, otherwise fall back to latest scored event
      const scoreEvent = finalisedEvent?.Score ? finalisedEvent : withScore;

      if (!scoreEvent?.Score) {
        console.log(`⚠️ No score data yet for ${match.home_team} vs ${match.away_team}`);
        continue;
      }

      const homeScore = scoreEvent.Score?.Participant1?.Total?.Goals ?? 0;
      const awayScore = scoreEvent.Score?.Participant2?.Total?.Goals ?? 0;

      // Try to extract a live match minute/clock from the latest event.
      // ⚠️ Field name unconfirmed — TxLINE docs don't publish this explicitly.
      // Check your raw event JSON for the actual clock field and adjust below if needed.
      const latestEvent = events[events.length - 1];
      const minute =
        latestEvent?.MatchClock ??
        latestEvent?.Clock ??
        latestEvent?.Minute ??
        latestEvent?.EventMinute ??
        null;

      const status = isFinished ? 'finished' : 'inprogress';

      await supabase.from("matches").update({
        home_score: homeScore,
        away_score: awayScore,
        minute,
        status,
        updated_at: new Date().toISOString(),
      }).eq("fixture_id", match.fixture_id);

      console.log(`✅ ${match.home_team} ${homeScore}-${awayScore} ${match.away_team} [${status}]`);

    } catch (err) {
      console.log(`❌ Error for ${match.fixture_id}:`, err);
    }
  }

  console.log("\n✅ Sync complete!");
}

main();