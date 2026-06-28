import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const TXLINE_BASE_URL = "https://txline.txodds.com";
const JWT = process.env.TXLINE_JWT!;
const API_TOKEN = process.env.TXLINE_API_TOKEN!;
const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
const headers = {
  Authorization: `Bearer ${JWT}`,
  "X-Api-Token": API_TOKEN,
  "Content-Type": "application/json",
};

async function main() {
  console.log("🔄 Syncing scores from TxLINE...\n");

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

      // Find game_finalised event first (most accurate final score)
      const finalised = events.find((e: any) => e.Action === 'game_finalised')
      // Or get latest event with Score
      const withScore = events.filter((e: any) => e.Score).pop()
      
      const scoreEvent = finalised || withScore
      
      if (!scoreEvent?.Score) {
        console.log(`⚠️ No score for ${match.home_team} vs ${match.away_team}`)
        continue
      }

      const homeScore = scoreEvent.Score?.Participant1?.Total?.Goals ?? 0
      const awayScore = scoreEvent.Score?.Participant2?.Total?.Goals ?? 0
      const isFinished = !!finalised || events.some((e: any) => e.Action === 'clock_adjustment' && e.StatusId === 5)
      const status = isFinished ? 'finished' : 'inprogress'

      await supabase.from("matches").update({
        home_score: homeScore,
        away_score: awayScore,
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