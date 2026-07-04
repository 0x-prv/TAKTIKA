import { supabase, AgentEvent } from '../lib/supabase'
import Navbar from '../components/Navbar'
import AgentConsole from '../components/agent/AgentConsole'

export const revalidate = 0

async function getRecentEvents(): Promise<AgentEvent[]> {
  const { data } = await supabase
    .from('agent_events')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  return data || []
}

export default async function AgentPage() {
  const events = await getRecentEvents()

  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Intro */}
        <div className="mb-8">
          <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
            🤖 Autonomous Agent
          </h1>
          <p className="text-sm mt-2 max-w-2xl" style={{ color: 'rgba(255,255,255,0.4)' }}>
            TAKTIKA runs an always-on agent that watches TxLINE's live score and odds streams,
            decides when a match state actually matters, and autonomously generates AI insights —
            without any human triggering it. Every decision it makes shows up here, in real time.
          </p>
        </div>

        {/* Explainer strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { icon: '🔌', label: 'Watches', desc: 'Live TxLINE streams' },
            { icon: '🧠', label: 'Decides', desc: 'What matters, debounced' },
            { icon: '✨', label: 'Generates', desc: '5 AI insights per event' },
            { icon: '🧹', label: 'Maintains', desc: 'Its own data lifecycle' },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl px-4 py-3 text-center"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              <div className="text-lg mb-1">{s.icon}</div>
              <p className="text-xs font-bold text-white">{s.label}</p>
              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>{s.desc}</p>
            </div>
          ))}
        </div>

        <AgentConsole initialEvents={events} />
      </div>
    </main>
  )
}