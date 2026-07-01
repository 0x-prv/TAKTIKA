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

async function backfillFixture(fixtureId: number) {
  const { data: jwtData } = await axios.post(`${TXLINE_BASE_URL}/auth/guest/start`);
  const res = await axios.get(`${TXLINE_BASE_URL}/api/scores/snapshot/${fixtureId}`, {
    headers: {
      Authorization: `Bearer ${jwtData.token}`,
      "X-Api-Token": API_TOKEN,
    },
  });

  const events = res.data as any[];

  // Pinaka-prioridad: game_finalised event (may penalty shootout info kung meron)
  const finalised = events.find((e) => e.Action === "game_finalised");
  // Fallback: pinaka-huling event na may Total.Goals
  const withGoals = events.filter(
    (e) => e.Score?.Participant1?.Total?.Goals != null || e.Score?.Participant2?.Total?.Goals != null
  ).pop();

  const scoreEvent = finalised || withGoals;
  if (!scoreEvent) {
    console.log(`⚠️ No score data found for fixture ${fixtureId}`);
    return;
  }

  const homeGoals = scoreEvent.Score?.Participant1?.Total?.Goals ?? 0;
  const awayGoals = scoreEvent.Score?.Participant2?.Total?.Goals ?? 0;

  // Penalty shootout score (kung meron) — para sa final outcome ng knockout matches
  const homePE = scoreEvent.Score?.Participant1?.PE?.Goals;
  const awayPE = scoreEvent.Score?.Participant2?.PE?.Goals;

  const isFinished = !!finalised;
  const status = isFinished ? "finished" : "inprogress";

  console.log(`Fixture ${fixtureId}: ${homeGoals}-${awayGoals}${homePE != null ? ` (pens ${homePE}-${awayPE})` : ""} [${status}]`);

  await supabase
    .from("matches")
    .update({
      home_score: homeGoals,
      away_score: awayGoals,
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("fixture_id", fixtureId);

  console.log(`✅ Updated fixture ${fixtureId}`);
}

backfillFixture(18172280).catch((err) => {
  console.error("❌ Backfill error:", err.message);
});