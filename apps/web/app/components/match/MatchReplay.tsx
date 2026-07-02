'use client'

import { useState, useEffect, useRef } from 'react'
import { MatchEvent } from '../../lib/supabase'

function getEventEmoji(type: string): string {
  switch (type) {
    case 'goal': return '⚽'
    case 'card': return '🟨'
    case 'odds_shift': return '📊'
    case 'kickoff': return '🟢'
    case 'halftime': return '⏸️'
    case 'fulltime': return '🏁'
    default: return '📌'
  }
}

function getEventColor(type: string): string {
  switch (type) {
    case 'goal': return '#F59E0B'
    case 'card': return '#EF4444'
    case 'odds_shift': return '#10B981'
    case 'kickoff': return '#10B981'
    case 'halftime': return '#6366F1'
    case 'fulltime': return '#F59E0B'
    default: return '#71717A'
  }
}

export default function MatchReplay({
  events,
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
}: {
  events: MatchEvent[]
  homeTeam: string
  awayTeam: string
  homeScore: number
  awayScore: number
}) {
  const [playing, setPlaying] = useState(false)
  const [visibleCount, setVisibleCount] = useState(0)
  const [summary, setSummary] = useState<string | null>(null)
  const [loadingSummary, setLoadingSummary] = useState(false)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  const sorted = [...events].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  const visibleEvents = sorted.slice(0, visibleCount)
  const isFinished = visibleCount >= sorted.length

  function startReplay() {
    setPlaying(true)
    setVisibleCount(0)
    setSummary(null)

    let count = 0
    intervalRef.current = setInterval(() => {
      count++
      setVisibleCount(count)
      if (count >= sorted.length) {
        clearInterval(intervalRef.current!)
        setPlaying(false)
        fetchSummary()
      }
    }, 1200)
  }

  function resetReplay() {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setPlaying(false)
    setVisibleCount(0)
    setSummary(null)
  }

  async function fetchSummary() {
    setLoadingSummary(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Give a 3-sentence pundit-style summary of this match: ${homeTeam} ${homeScore} - ${awayScore} ${awayTeam}. Events: ${sorted.map(e => e.description).join(', ')}`,
          history: [],
        }),
      })
      const data = await res.json()
      setSummary(data.reply)
    } catch {
      setSummary(null)
    } finally {
      setLoadingSummary(false)
    }
  }

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [])

  if (events.length === 0) return null

  return (
    <div className="rounded-xl mb-6 overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between"
        style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}>
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
          🎬 Match Replay
        </span>
        <div className="flex items-center gap-2">
          {playing && (
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#F59E0B' }}></div>
              <span className="text-xs" style={{ color: '#F59E0B' }}>Replaying...</span>
            </div>
          )}
          {isFinished && !playing && visibleCount > 0 && (
            <span className="text-xs" style={{ color: '#10B981' }}>✓ Complete</span>
          )}
        </div>
      </div>

      <div className="px-5 py-4" style={{ background: '#0d0d0d' }}>
        {/* Score header */}
        <div className="flex items-center justify-between mb-5 pb-4"
          style={{ borderBottom: '1px solid #1a1a1a' }}>
          <p className="text-sm font-bold text-white">{homeTeam}</p>
          <div className="text-center">
            <p className="text-2xl font-black" style={{ color: '#F59E0B' }}>
              {homeScore} — {awayScore}
            </p>
            <p className="text-xs text-zinc-600 mt-0.5">Full Time</p>
          </div>
          <p className="text-sm font-bold text-white">{awayTeam}</p>
        </div>

        {/* Start button */}
        {visibleCount === 0 && !playing && (
          <button
            onClick={startReplay}
            className="w-full rounded-xl py-3 text-sm font-bold transition-all mb-4"
            style={{ background: '#F59E0B', color: '#000' }}
          >
            ▶ Play Match Replay
          </button>
        )}

        {/* Reset button */}
        {(playing || visibleCount > 0) && (
          <button
            onClick={resetReplay}
            disabled={playing}
            className="w-full rounded-xl py-2 text-xs font-bold mb-4 transition-all"
            style={{
              background: '#1a1a1a',
              border: '1px solid #2a2a2a',
              color: playing ? '#444' : 'rgba(255,255,255,0.4)',
              cursor: playing ? 'not-allowed' : 'pointer',
            }}
          >
            ↺ Reset Replay
          </button>
        )}

        {/* Timeline */}
        <div className="flex flex-col gap-3">
          {visibleEvents.map((event, i) => (
            <div
              key={event.id}
              className="flex gap-3 items-start"
              style={{
                animation: 'fadeSlideIn 0.4s ease forwards',
              }}
            >
              {/* Timeline dot */}
              <div className="flex flex-col items-center shrink-0 mt-1">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-sm shrink-0"
                  style={{ background: `${getEventColor(event.event_type)}20`, border: `1px solid ${getEventColor(event.event_type)}40` }}
                >
                  {getEventEmoji(event.event_type)}
                </div>
                {i < visibleEvents.length - 1 && (
                  <div className="w-px flex-1 mt-1" style={{ background: '#1f1f1f', minHeight: '16px' }} />
                )}
              </div>

              {/* Event content */}
              <div className="flex-1 rounded-xl px-4 py-3 mb-1"
                style={{ background: '#111', border: '1px solid #1a1a1a' }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold uppercase tracking-widest"
                    style={{ color: getEventColor(event.event_type) }}>
                    {event.event_type.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-zinc-700">
                    {new Date(event.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">{event.description}</p>
                {event.ai_commentary && (
                  <div className="mt-2 pt-2" style={{ borderTop: '1px solid #1f1f1f' }}>
                    <p className="text-xs leading-relaxed" style={{ color: 'rgba(245,158,11,0.6)' }}>
                      🤖 {event.ai_commentary}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* AI Summary */}
        {isFinished && visibleCount > 0 && (
          <div className="mt-4 rounded-xl px-4 py-3"
            style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#F59E0B' }}>
              🤖 AI Match Summary
            </p>
            {loadingSummary ? (
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin"></div>
                <p className="text-xs text-zinc-500">Generating summary...</p>
              </div>
            ) : summary ? (
              <p className="text-xs text-zinc-300 leading-relaxed">{summary}</p>
            ) : null}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  )
}