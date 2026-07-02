'use client'

import { useState, useEffect } from 'react'
import { MatchEvent } from '../../lib/supabase'

type Debrief = {
  headline: string
  summary: string
  man_of_match: string
  tactical_verdict: string
  rating_home: number
  rating_away: number
}

export default function PostMatchDebrief({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  events,
}: {
  homeTeam: string
  awayTeam: string
  homeScore: number
  awayScore: number
  events: MatchEvent[]
}) {
  const [debrief, setDebrief] = useState<Debrief | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchDebrief() {
      try {
        const res = await fetch('/api/debrief', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ homeTeam, awayTeam, homeScore, awayScore, events }),
        })
        const data = await res.json()
        if (data.debrief) setDebrief(data.debrief)
      } catch {
        // silent fail
      } finally {
        setLoading(false)
      }
    }
    fetchDebrief()
  }, [])

  if (loading) return (
    <div className="rounded-xl px-5 py-5 mb-6" style={{ background: '#0d0d0d', border: '1px solid #1a1a1a' }}>
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin"></div>
        <p className="text-xs text-zinc-500">Generating match debrief...</p>
      </div>
    </div>
  )

  if (!debrief) return null

  return (
    <div className="rounded-xl mb-6 overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
      {/* Header */}
      <div className="px-5 py-3" style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}>
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
          🏁 Post-Match Debrief
        </span>
      </div>

      <div className="px-5 py-4" style={{ background: '#0a0a0a' }}>
        {/* Headline */}
        <p className="text-base font-bold text-white leading-snug mb-4">
          {debrief.headline}
        </p>

        {/* Ratings */}
        <div className="flex gap-3 mb-4">
          {[
            { label: homeTeam, rating: debrief.rating_home },
            { label: awayTeam, rating: debrief.rating_away },
          ].map((r) => (
            <div key={r.label} className="flex-1 text-center rounded-lg py-3" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
              <p className="text-2xl font-black" style={{ color: '#F59E0B' }}>{r.rating}</p>
              <p className="text-xs text-zinc-600 mt-1">{r.label}</p>
            </div>
          ))}
        </div>

        {/* Summary */}
        <p className="text-sm text-zinc-400 leading-relaxed mb-4 pb-4" style={{ borderBottom: '1px solid #1a1a1a' }}>
          {debrief.summary}
        </p>

        {/* Man of the match */}
        <div className="rounded-lg px-4 py-3 mb-3" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#F59E0B' }}>
            ⭐ Man of the Match
          </p>
          <p className="text-sm text-zinc-300">{debrief.man_of_match}</p>
        </div>

        {/* Tactical verdict */}
        <div className="rounded-lg px-4 py-3" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: 'rgba(255,255,255,0.3)' }}>
            🎯 Tactical Verdict
          </p>
          <p className="text-sm text-zinc-400 leading-relaxed">{debrief.tactical_verdict}</p>
        </div>
      </div>
    </div>
  )
}