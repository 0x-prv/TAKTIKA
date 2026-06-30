'use client'

import { useEffect, useState } from 'react'
import { supabase, MatchEvent } from '../lib/supabase'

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

  return (
    <div>
      <p className="text-xs text-zinc-600 uppercase tracking-widest font-medium mb-4">
        Live Feed
      </p>

      {events.length === 0 ? (
        <div className="rounded-2xl py-16 text-center" style={{ border: '1px solid #1a1a1a', background: '#0d0d0d' }}>
          <div className="text-3xl mb-3">🤖</div>
          <p className="text-sm text-zinc-500 font-medium">Waiting for match events</p>
          <p className="text-xs text-zinc-700 mt-1">Events will appear here in real-time</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((event) => (
            <div key={event.id} className="rounded-xl px-5 py-4" style={{
              background: '#0d0d0d',
              border: '1px solid #1a1a1a'
            }}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-base">{getEventEmoji(event.event_type)}</span>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
                  {event.event_type.replace('_', ' ')}
                </span>
                <span className="text-xs text-zinc-700 ml-auto">
                  {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">{event.description}</p>
              {event.ai_commentary && (
                <div className="mt-3 pl-3 py-2" style={{ borderLeft: '2px solid #F59E0B20', borderRadius: '0 4px 4px 0' }}>
                  <p className="text-xs leading-relaxed" style={{ color: '#F59E0B99' }}>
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
    case 'state_change': return '📍'
    default: return '📌'
  }
}