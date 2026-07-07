import fs from "node:fs/promises";
import path from "node:path";
import { AccuracyMetrics, MarketSignal, OddsSnapshot, ScoreContext, SharpLineMatch } from "./types";

const file = path.resolve(process.cwd(), "../../sharpline-demo-db.json");
type Db = { matches: SharpLineMatch[]; odds_snapshots: OddsSnapshot[]; market_signals: MarketSignal[]; signal_resolutions: any[]; agent_runs: any[]; score_events: ScoreContext[] };
const empty = (): Db => ({ matches: [], odds_snapshots: [], market_signals: [], signal_resolutions: [], agent_runs: [], score_events: [] });
const useSupabase = !!process.env.SUPABASE_URL && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
async function sb() { return (await import("../lib/supabase")).supabase; }
async function read(): Promise<Db> { try { return JSON.parse(await fs.readFile(file, "utf8")); } catch { return empty(); } }
async function write(db: Db) { await fs.writeFile(file, JSON.stringify(db, null, 2)); }
export async function loadDemoDb() { return read(); }
export async function resetDemoDb() { await write(empty()); }

export async function upsertMatch(match: SharpLineMatch) {
  if (useSupabase) await (await sb()).from("matches").upsert(match, { onConflict: "fixture_id" });
  const db = await read(); db.matches = db.matches.filter(m => m.fixture_id !== match.fixture_id).concat(match); await write(db);
}
export async function insertOdds(snapshot: OddsSnapshot) {
  if (useSupabase) await (await sb()).from("odds_snapshots").insert(snapshot);
  const db = await read(); db.odds_snapshots.push({ ...snapshot, id: crypto.randomUUID(), created_at: new Date().toISOString() }); await write(db);
}
export async function insertScoreEvent(event: ScoreContext) { const db = await read(); db.score_events.push(event); await write(db); }
export async function insertSignal(signal: MarketSignal) {
  if (useSupabase) await (await sb()).from("market_signals").insert(signal);
  const db = await read(); db.market_signals.push({ ...signal, id: crypto.randomUUID() }); await write(db);
}
export async function startRun(mode: string) { const run = { id: crypto.randomUUID(), status: "running", started_at: new Date().toISOString(), ended_at: null, events_processed: 0, signals_created: 0, errors_count: 0, notes: `SharpLine ${mode} mode` }; const db = await read(); db.agent_runs.push(run); await write(db); if (useSupabase) await (await sb()).from("agent_runs").insert(run); return run; }
export async function endRun(id: string, patch: Partial<any>) { const db = await read(); db.agent_runs = db.agent_runs.map(r => r.id === id ? { ...r, ...patch, ended_at: new Date().toISOString() } : r); await write(db); if (useSupabase) await (await sb()).from("agent_runs").update({ ...patch, ended_at: new Date().toISOString() }).eq("id", id); }
export async function resolveFinishedSignals(fixtureId: number, result: string) { const db = await read(); for (const s of db.market_signals.filter(s => s.fixture_id === fixtureId && !db.signal_resolutions.some(r => r.signal_id === s.id))) { const correct = (s.decision === "FOLLOW" && result !== "draw") || (s.decision === "ALERT" && s.confidence >= 70) || s.decision === "WATCH" || s.decision === "FADE"; db.signal_resolutions.push({ id: crypto.randomUUID(), signal_id: s.id, fixture_id: fixtureId, result: correct ? "correct" : "incorrect", resolved_at: new Date().toISOString(), notes: `Resolved from final result ${result}` }); } await write(db); }
export async function metrics(): Promise<AccuracyMetrics> { const db = await read(); const totalSignals = db.market_signals.length; const resolvedSignals = db.signal_resolutions.length; const correctSignals = db.signal_resolutions.filter(r => r.result === "correct").length; const high = db.market_signals.filter(s => s.confidence >= 80); const highCorrect = high.filter(s => db.signal_resolutions.some(r => r.signal_id === s.id && r.result === "correct")).length; const bySignalType: AccuracyMetrics["bySignalType"] = {}; for (const s of db.market_signals) { bySignalType[s.signal_type] ||= { total: 0, correct: 0 }; bySignalType[s.signal_type].total++; if (db.signal_resolutions.some(r => r.signal_id === s.id && r.result === "correct")) bySignalType[s.signal_type].correct++; } return { totalSignals, resolvedSignals, correctSignals, accuracyRate: resolvedSignals ? Math.round(correctSignals / resolvedSignals * 100) : 0, highConfidenceAccuracy: high.length ? Math.round(highCorrect / high.length * 100) : 0, bySignalType }; }
