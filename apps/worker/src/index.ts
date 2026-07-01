import { validateEnv } from "./config/env";
import { connectStream } from "./lib/sse-stream";
import { syncFixtures } from "./services/fixtures.service";
import { autoStatusCleanup } from "./services/cleanup.service";
import { processScoreEvent } from "./services/score-event.service";
import { processOddsEvent } from "./services/odds-event.service";
import { pollScores } from "./services/score-poll.service";

async function main() {
  console.log("🚀 TAKTIKA Autonomous Agent Starting...\n");

  validateEnv();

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
    await pollScores()
  }, 5 * 60 * 1000)

  console.log("📡 Autonomous agent running — streams connected, timers active\n");
}

main().catch((err) => {
  console.error("❌ Agent failed:", err.message);
  process.exit(1);
});