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
  console.log("🧪 Testing TxLINE Historical Data...\n");

  // Step 1: Get fixtures snapshot
  console.log("📋 Fetching fixtures...");
  const fixturesRes = await fetch(
    `${TXLINE_BASE_URL}/api/fixtures/snapshot`,
    { headers }
  );
  const fixtures = await fixturesRes.json() as any[];
  console.log(`✅ Got ${fixtures.length} fixtures\n`);

  if (fixtures.length === 0) {
    console.log("No fixtures found.");
    return;
  }

  // Show first 5
  console.log("First 5 fixtures:");
  fixtures.slice(0, 5).forEach((f, i) => {
    console.log(`  ${i + 1}. [${f.FixtureId}] ${f.Participant1} vs ${f.Participant2} — ${new Date(f.StartTime).toISOString()}`);
  });

  // Step 2: Seed matches table with fixtures
  console.log("\n💾 Seeding matches table...");
  for (const f of fixtures) {
   await supabase.from("matches").upsert({
  fixture_id: f.FixtureId,
  home_team: f.Participant1,
  away_team: f.Participant2,
  status: "prematch",
  start_time: new Date(f.StartTime).toISOString(),
  updated_at: new Date().toISOString(),
}, { onConflict: "fixture_id" });
  }
  console.log("✅ Matches seeded\n");

  // Step 3: Try historical scores for first fixture
  const firstFixture = fixtures[0];
  console.log(`📊 Fetching historical scores for fixture ${firstFixture.FixtureId}...`);
  
  const scoresRes = await fetch(
    `${TXLINE_BASE_URL}/api/scores/historical/${firstFixture.FixtureId}`,
    { headers }
  );
  const scores = await scoresRes.json() as any[];
  console.log(`✅ Got ${scores.length} score updates\n`);

  if (scores.length > 0) {
    console.log("Sample score update:");
    console.log(JSON.stringify(scores[0], null, 2));
  }
}

main().catch((err) => {
  console.error("❌ Test failed:", err);
});