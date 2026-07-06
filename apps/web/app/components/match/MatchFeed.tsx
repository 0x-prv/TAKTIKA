'use client'

import { useEffect, useState } from 'react'
import { supabase, MatchEvent } from '../../lib/supabase'


export default function MatchFeed({
  matchId,
  initialEvents
}: {
  matchId: number
  initialEvents: MatchEvent[]
}) {
  const [events, setEvents] = useState<MatchEvent[]>(initialEvents)

  useEffect(() => {
    const channel = supabase
      .channel(`match-${matchId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'match_events',
          filter: `fixture_id=eq.${matchId}`,
        },
        (payload) => {
          setEvents((prev) => [payload.new as MatchEvent, ...prev])
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [matchId])

  const visibleEvents = events.filter(
    (e) => !!e.ai_commentary || e.event_type !== 'odds_shift'
  )

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs text-zinc-600 uppercase tracking-widest font-medium">
          Live Feed
        </p>
        <span className="flex items-center gap-1.5 text-xs text-zinc-700">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 bg-amber-400"></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-400"></span>
          </span>
          Agent monitoring
        </span>
      </div>

      {visibleEvents.length === 0 ? (
        <div className="rounded-3xl py-16 text-center border border-white/10 bg-white/[0.03]">
          <div className="text-3xl mb-3">🤖</div>
          <p className="text-sm text-slate-400 font-medium">No significant signals yet</p>
          <p className="text-xs text-zinc-700 mt-1">Agent is scanning odds & match state in real-time</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {visibleEvents.map((event) => (
            <div key={event.id} className="rounded-2xl px-5 py-4 border border-white/10 bg-white/[0.03]">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base">{getEventEmoji(event.event_type)}</span>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  {event.event_type.replace('_', ' ')}
                </span>
                <span className="text-xs text-zinc-700 ml-auto">
                  {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{event.description}</p>
              {event.ai_commentary && (
                <div className="mt-3 pl-3 py-2 border-l-2 border-amber-500/20 rounded-r">
                  <p className="text-xs leading-relaxed text-amber-400/70">
                    🤖 {event.ai_commentary}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function getEventEmoji(type: string): string {
  switch (type) {
    case 'goal': return '⚽'
    case 'card': return '🟨'
    case 'odds_shift': return '📊'
    case 'kickoff': return '🟢'
    case 'halftime': return '⏸️'
    case 'fulltime': return '🏁'
    case 'state_change': return '🧠'
    default: return '📌'
  }
}