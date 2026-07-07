import { detectSignals } from "./engine";
import { log } from "./logger";
import { endRun, insertOdds, insertScoreEvent, insertSignal, loadDemoDb, metrics, resetDemoDb, resolveFinishedSignals, startRun, upsertMatch } from "./store";
import { OddsSnapshot, SharpLineMatch } from "./types";

const at = (s: number) => new Date(Date.now() + s * 1000).toISOString();
const match: SharpLineMatch = { fixture_id: 9001, home_team: "USA", away_team: "Mexico", status: "inprogress", minute: 54, home_score: 1, away_score: 1, start_time: at(-3600), updated_at: at(0) };
const odds = (s: number, h: number, d: number, a: number): OddsSnapshot => ({ fixture_id: 9001, market: "1X2", home_odds: h, draw_odds: d, away_odds: a, source_timestamp: at(s) });

export async function runDemo() {
  log("info", "SharpLine demo mode uses simulated TxLINE-like events; it is not live data.");
  await resetDemoDb();
  const run = await startRun("demo");
  let events = 0, signals = 0, errors = 0;
  try {
    await upsertMatch(match);
    const sequence = [odds(0, 2.40, 3.10, 2.90), odds(35, 2.05, 3.25, 3.45), odds(70, 1.80, 3.40, 4.10), odds(125, 2.22, 3.20, 3.20), odds(190, 2.55, 3.00, 2.70), odds(250, 2.10, 3.10, 3.55)];
    for (const snap of sequence) {
      const db = await loadDemoDb();
      const found = await detectSignals(match, snap, { odds: db.odds_snapshots, scoreEvents: db.score_events, signals: db.market_signals });
      await insertOdds(snap); events++;
      for (const signal of found) { await insertSignal(signal); signals++; log("info", "signal_created", { signal }); }
      if (events === 3) await insertScoreEvent({ fixture_id: 9001, minute: 56, home_score: 2, away_score: 1, event_type: "goal", created_at: at(115) });
    }
    await upsertMatch({ ...match, status: "finished", minute: 90, home_score: 2, away_score: 1, updated_at: at(3600) });
    await resolveFinishedSignals(9001, "home_win");
    log("info", "accuracy_metrics", { metrics: await metrics() });
    await endRun(run.id, { status: "completed", events_processed: events, signals_created: signals, errors_count: errors });
  } catch (err: any) {
    errors++; await endRun(run.id, { status: "failed", events_processed: events, signals_created: signals, errors_count: errors, notes: err.message }); throw err;
  }
}

runDemo().catch((err) => { log("error", "demo_failed", { error: err.message }); process.exit(1); });
