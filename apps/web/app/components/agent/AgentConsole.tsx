'use client'

import { useEffect, useRef, useState } from 'react'
import { supabase, AgentEvent } from '../../lib/supabase'

const ACTION_META: Record<AgentEvent['action_type'], { icon: string; label: string }> = {
  stream_connected: { icon: '🔌', label: 'Stream Connected' },
  stream_reconnecting: { icon: '🔄', label: 'Reconnecting' },
  stream_error: { icon: '⚠️', label: 'Stream Error' },
  fixtures_sync_start: { icon: '📋', label: 'Syncing Fixtures' },
  fixtures_sync_complete: { icon: '📋', label: 'Fixtures Synced' },
  status_cleanup: { icon: '🧹', label: 'Status Cleanup' },
  match_archived: { icon: '🗑️', label: 'Match Archived' },
  score_event: { icon: '⚽', label: 'Score Event' },
  goal_detected: { icon: '⚽', label: 'Goal Detected' },
  card_detected: { icon: '🟨', label: 'Card Detected' },
  odds_shift: { icon: '📊', label: 'Odds Shift' },
  insight_generation_start: { icon: '🧠', label: 'Generating Insights' },
  insight_generation_complete: { icon: '✅', label: 'Insights Ready' },
  insight_debounced: { icon: '⏭️', label: 'Debounced' },
  commentary_generated: { icon: '🤖', label: 'AI Commentary' },
}

const STATUS_COLOR: Record<AgentEvent['status'], string> = {
  info: '#6366F1',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
}

const MAX_EVENTS = 100

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  return `${h}h ago`
}

export default function AgentConsole({
  initialEvents,
}: {
  initialEvents: AgentEvent[]
}) {
  const [events, setEvents] = useState<AgentEvent[]>(initialEvents)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [flashIds, setFlashIds] = useState<Set<string>>(new Set())
  const [, forceTick] = useState(0)

  // Re-render every 10s lang para mag-update ang "Xs ago" labels
  useEffect(() => {
    const t = setInterval(() => forceTick((n) => n + 1), 10000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const channel = supabase
      .channel('agent-console')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'agent_events' },
        (payload) => {
          const newEvent = payload.new as AgentEvent
          setEvents((prev) => [newEvent, ...prev].slice(0, MAX_EVENTS))
          setFlashIds((prev) => new Set(prev).add(newEvent.id))
          setTimeout(() => {
            setFlashIds((prev) => {
              const next = new Set(prev)
              next.delete(newEvent.id)
              return next
            })
          }, 1500)
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  const statusCounts = events.reduce(
    (acc, e) => {
      acc[e.status] = (acc[e.status] ?? 0) + 1
      return acc
    },
    {} as Record<AgentEvent['status'], number>
  )

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
      {/* Header */}
      <div
        className="px-5 py-4 flex items-center justify-between flex-wrap gap-3"
        style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10B981' }}></span>
            <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#10B981' }}></span>
          </span>
          <span className="text-sm font-bold uppercase tracking-widest text-white">
            🤖 Agent Console
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          <span>{events.length} events</span>
          {statusCounts.success ? <span style={{ color: STATUS_COLOR.success }}>{statusCounts.success} ✓</span> : null}
          {statusCounts.warning ? <span style={{ color: STATUS_COLOR.warning }}>{statusCounts.warning} ⚠</span> : null}
          {statusCounts.error ? <span style={{ color: STATUS_COLOR.error }}>{statusCounts.error} ✕</span> : null}
        </div>
      </div>

      {/* Feed */}
      <div
        className="px-3 py-3 flex flex-col gap-1.5 overflow-y-auto"
        style={{ background: '#08080a', maxHeight: '640px', fontFamily: 'var(--font-geist-mono, monospace)' }}
      >
        {events.length === 0 ? (
          <div className="py-16 text-center">
            <div className="text-3xl mb-3">🤖</div>
            <p className="text-sm text-zinc-500 font-medium">Agent is warming up...</p>
            <p className="text-xs text-zinc-700 mt-1">Waiting for the first autonomous action</p>
          </div>
        ) : (
          events.map((e) => {
            const meta = ACTION_META[e.action_type] ?? { icon: '📌', label: e.action_type }
            const isExpanded = expandedId === e.id
            const isFlashing = flashIds.has(e.id)
            const color = STATUS_COLOR[e.status]

            return (
              <div
                key={e.id}
                onClick={() => setExpandedId(isExpanded ? null : e.id)}
                className="rounded-lg px-3 py-2 cursor-pointer transition-all duration-300"
                style={{
                  background: isFlashing ? `${color}14` : '#0e0e12',
                  border: `1px solid ${isFlashing ? `${color}50` : '#1a1a1a'}`,
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span className="text-sm shrink-0 mt-0.5">{meta.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold truncate" style={{ color: 'rgba(255,255,255,0.85)' }}>
                        {e.title}
                      </p>
                      <span className="text-[10px] shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }}>
                        {timeAgo(e.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                        style={{ color, background: `${color}15` }}
                      >
                        {meta.label}
                      </span>
                    </div>
                    {isExpanded && e.detail && (
                      <p className="text-[11px] mt-2 leading-relaxed" style={{ color: 'rgba(255,255,255,0.5)' }}>
                        {e.detail}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
