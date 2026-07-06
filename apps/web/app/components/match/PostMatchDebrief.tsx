'use client'

import { useState, useEffect } from 'react'
import { MatchEvent } from '../../lib/supabase'
import Panel, { PanelEyebrow } from '../ui/Panel'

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
    <Panel className="mb-6">
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded-full border border-amber-500 border-t-transparent animate-spin"></div>
        <p className="text-xs text-slate-500">Generating match debrief...</p>
      </div>
    </Panel>
  )

  if (!debrief) return null

  return (
    <Panel className="mb-6">
      <PanelEyebrow>🏁 Post-Match Debrief</PanelEyebrow>

      <p className="text-base font-bold text-white leading-snug mt-3 mb-4">
        {debrief.headline}
      </p>

      <div className="flex gap-3 mb-4">
        {[
          { label: homeTeam, rating: debrief.rating_home },
          { label: awayTeam, rating: debrief.rating_away },
        ].map((r) => (
          <div key={r.label} className="flex-1 text-center rounded-2xl border border-white/10 bg-white/[0.04] py-3">
            <p className="text-2xl font-black text-amber-400">{r.rating}</p>
            <p className="text-xs text-slate-500 mt-1">{r.label}</p>
          </div>
        ))}
      </div>

      <p className="text-sm text-slate-400 leading-relaxed mb-4 pb-4 border-b border-white/10">
        {debrief.summary}
      </p>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 mb-3">
        <p className="text-xs font-bold uppercase tracking-widest mb-1 text-amber-400">
          ⭐ Man of the Match
        </p>
        <p className="text-sm text-slate-300">{debrief.man_of_match}</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-widest mb-1 text-slate-500">
          🎯 Tactical Verdict
        </p>
        <p className="text-sm text-slate-400 leading-relaxed">{debrief.tactical_verdict}</p>
      </div>
    </Panel>
  )
}