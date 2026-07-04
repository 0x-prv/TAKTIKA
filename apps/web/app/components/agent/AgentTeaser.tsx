import Link from 'next/link'
import { supabase } from '../../lib/supabase'

async function getTeaserData() {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()

  const [{ count }, { data: latest }] = await Promise.all([
    supabase
      .from('agent_events')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', oneHourAgo),
    supabase
      .from('agent_events')
      .select('title, action_type, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ])

  return { count: count ?? 0, latest }
}

export default async function AgentTeaser() {
  const { count, latest } = await getTeaserData()

  return (
    <Link
      href="/agent"
      className="group flex items-center justify-between gap-4 rounded-2xl px-5 py-4 transition-all hover:-translate-y-0.5"
      style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10B981' }}></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: '#10B981' }}></span>
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-white">
            🤖 Autonomous Agent is live — {count} action{count === 1 ? '' : 's'} in the last hour
          </p>
          {latest && (
            <p className="text-xs mt-0.5 truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>
              Latest: {latest.title}
            </p>
          )}
        </div>
      </div>
      <span
        className="text-xs font-bold uppercase tracking-widest shrink-0 flex items-center gap-1 transition-transform group-hover:translate-x-1"
        style={{ color: '#10B981' }}
      >
        View Console →
      </span>
    </Link>
  )
}