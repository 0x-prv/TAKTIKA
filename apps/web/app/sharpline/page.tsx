import fs from 'node:fs/promises'
import path from 'node:path'
import { supabase } from '../lib/supabase'

export const dynamic = 'force-dynamic'

type Signal = { id?: string; fixture_id: number; match_name?: string; market: string; previous_odds: number; current_odds: number; percent_change: number; decision: string; confidence: number; severity: string; created_at: string; explanation: string; reason_code: string; rule_triggered?: string; direction: string; signal_type: string }
type Run = { status: string; started_at: string; ended_at?: string; events_processed: number; signals_created: number; errors_count: number; notes?: string }
type Db = { matches: any[]; odds_snapshots: any[]; market_signals: Signal[]; signal_resolutions: any[]; agent_runs: Run[] }
async function localDb(): Promise<Db> { try { return JSON.parse(await fs.readFile(path.resolve(process.cwd(), '../../sharpline-demo-db.json'), 'utf8')) } catch { return { matches: [], odds_snapshots: [], market_signals: [], signal_resolutions: [], agent_runs: [] } } }
async function getData() {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const [signals, runs, matches, resolutions, odds] = await Promise.all([
      supabase.from('market_signals').select('*').order('created_at', { ascending: false }).limit(20),
      supabase.from('agent_runs').select('*').order('started_at', { ascending: false }).limit(10),
      supabase.from('matches').select('*').order('updated_at', { ascending: false }).limit(20),
      supabase.from('signal_resolutions').select('*'),
      supabase.from('odds_snapshots').select('*').order('source_timestamp', { ascending: false }).limit(20),
    ])
    return { market_signals: signals.data || [], agent_runs: runs.data || [], matches: matches.data || [], signal_resolutions: resolutions.data || [], odds_snapshots: odds.data || [] } as Db
  }
  return localDb()
}
function pct(n: number) { return `${Math.round(n)}%` }
export default async function SharpLineDashboard() {
  const db = await getData(); const signals = db.market_signals; const latest = signals[0]; const today = new Date().toISOString().slice(0,10)
  const resolved = db.signal_resolutions.length; const correct = db.signal_resolutions.filter(r => r.result === 'correct').length; const accuracy = resolved ? Math.round(correct / resolved * 100) : 0; const high = signals.filter(s => s.confidence >= 80); const run = db.agent_runs[0]
  return <main className="min-h-screen bg-[#070b14] text-white px-6 py-8"><div className="mx-auto max-w-7xl space-y-8">
    <header className="flex flex-col gap-2 rounded-3xl border border-amber-400/20 bg-gradient-to-br from-slate-900 to-amber-950/30 p-8"><span className="text-xs font-bold uppercase tracking-[0.35em] text-amber-300">Demo/simulated data is clearly labeled when SHARPLINE_DEMO is used</span><h1 className="text-5xl font-black">SharpLine</h1><p className="text-xl text-slate-300">Autonomous Sports Market Intelligence</p></header>
    <section className="grid gap-4 md:grid-cols-6">{[
      ['Agent status', run?.status === 'running' ? 'Running' : run ? 'Offline' : 'No runs'], ['TxLINE connection', process.env.SHARPLINE_DEMO ? 'Demo mode' : 'Connected'], ['Signals detected today', signals.filter(s => s.created_at?.startsWith(today)).length], ['High-confidence alerts', high.length], ['Accuracy rate', pct(accuracy)], ['Latest market movement', latest ? `${latest.percent_change}% ${latest.direction}` : 'None']
    ].map(([k,v]) => <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"><p className="text-xs uppercase tracking-widest text-slate-400">{k}</p><p className="mt-3 text-2xl font-bold">{v}</p></div>)}</section>
    <section className="grid gap-6 lg:grid-cols-3"><div className="lg:col-span-2 rounded-2xl border border-white/10 bg-slate-950 p-5"><h2 className="mb-4 text-xl font-bold">Latest Signals</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="text-left text-slate-400"><tr><th>Match</th><th>Market</th><th>Movement</th><th>Decision</th><th>Confidence</th><th>Severity</th><th>Time</th></tr></thead><tbody>{signals.map(s => <tr key={s.id || s.created_at} className="border-t border-white/10"><td className="py-3">{s.match_name || `Fixture ${s.fixture_id}`}</td><td>{s.market}</td><td>{s.previous_odds} → {s.current_odds} ({s.percent_change}%)</td><td className="font-bold text-amber-300">{s.decision}</td><td>{s.confidence}%</td><td>{s.severity}</td><td>{new Date(s.created_at).toLocaleTimeString()}</td></tr>)}</tbody></table></div></div>
    <aside className="rounded-2xl border border-white/10 bg-slate-950 p-5"><h2 className="text-xl font-bold">Accuracy Metrics</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt>Signals created</dt><dd>{signals.length}</dd></div><div className="flex justify-between"><dt>Resolved signals</dt><dd>{resolved}</dd></div><div className="flex justify-between"><dt>Correct</dt><dd>{correct}</dd></div><div className="flex justify-between"><dt>High-confidence accuracy</dt><dd>{pct(high.length ? Math.round(high.filter(s => db.signal_resolutions.some(r => r.signal_id === s.id && r.result === 'correct')).length / high.length * 100) : 0)}</dd></div></dl></aside></section>
    {latest && <section className="rounded-2xl border border-amber-400/20 bg-amber-950/10 p-6"><h2 className="text-2xl font-bold">Signal Detail</h2><div className="mt-4 grid gap-4 md:grid-cols-2"><div><p className="text-slate-400">What happened</p><p>{latest.match_name}: {latest.market} moved from {latest.previous_odds} to {latest.current_odds}.</p></div><div><p className="text-slate-400">Deterministic rule triggered</p><p>{latest.reason_code} — {latest.rule_triggered}</p></div><div><p className="text-slate-400">AI/fallback explanation</p><p>{latest.explanation}</p></div><div><p className="text-slate-400">Resolution status</p><p>{db.signal_resolutions.find(r => r.signal_id === latest.id)?.result || 'pending'}</p></div></div></section>}
    <section className="grid gap-6 lg:grid-cols-2"><div className="rounded-2xl border border-white/10 bg-slate-950 p-5"><h2 className="text-xl font-bold">Match / Market Timeline</h2><ol className="mt-4 space-y-2 text-sm text-slate-300">{db.odds_snapshots.slice(0,8).map((o,i) => <li key={i}>Fixture {o.fixture_id}: H {o.home_odds} / D {o.draw_odds} / A {o.away_odds}</li>)}</ol></div><div className="rounded-2xl border border-white/10 bg-slate-950 p-5"><h2 className="text-xl font-bold">Agent Run Log</h2><ol className="mt-4 space-y-2 text-sm text-slate-300">{db.agent_runs.map((r,i) => <li key={i}>{r.status}: {r.events_processed} events, {r.signals_created} signals, {r.errors_count} errors</li>)}</ol></div></section>
  </div></main>
}
