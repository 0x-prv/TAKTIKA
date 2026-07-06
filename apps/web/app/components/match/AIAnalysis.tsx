'use client'

import { useState, useEffect } from 'react'
import Panel, { PanelEyebrow } from '../ui/Panel'

type Analysis = {
  verdict: string
  home_strengths: string
  away_strengths: string
  key_battle: string
  prediction: string
  confidence: string
}

export default function AIAnalysis({ 
  homeTeam, 
  awayTeam,
  status
}: { 
  homeTeam: string
  awayTeam: string
  status: string
}) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    async function fetchAnalysis() {
      try {
        const res = await fetch('/api/analysis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ homeTeam, awayTeam }),
        })
        const data = await res.json()
        if (data.analysis) setAnalysis(data.analysis)
        else setError(true)
      } catch {
        setError(true)
      } finally {
        setLoading(false)
      }
    }

    fetchAnalysis()
  }, [homeTeam, awayTeam])

  if (loading) return (
    <Panel className="mb-6">
      <div className="flex items-center gap-2 mb-4">
        <PanelEyebrow>🤖 AI Tactical Analysis</PanelEyebrow>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-4 h-4 rounded-full border-2 border-amber-500 border-t-transparent animate-spin"></div>
        <p className="text-xs text-slate-500">Generating tactical breakdown...</p>
      </div>
    </Panel>
  )

  if (error || !analysis) return null

  const confidenceColor = {
    'High': '#10B981',
    'Medium': '#F59E0B',
    'Low': '#EF4444',
  }[analysis.confidence] || '#F59E0B'

  return (
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <PanelEyebrow>🤖 AI Tactical Analysis</PanelEyebrow>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Confidence:</span>
          <span className="text-xs font-bold" style={{ color: confidenceColor }}>
            {analysis.confidence}
          </span>
        </div>
      </div>

      <p className="text-sm font-semibold text-white leading-relaxed mb-4 pb-4 border-b border-white/10">
        "{analysis.verdict}"
      </p>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <p className="text-xs font-bold mb-2 uppercase tracking-widest text-amber-400">
            {homeTeam}
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">{analysis.home_strengths}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <p className="text-xs font-bold mb-2 uppercase tracking-widest text-amber-400">
            {awayTeam}
          </p>
          <p className="text-xs text-slate-400 leading-relaxed">{analysis.away_strengths}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 mb-4">
        <p className="text-xs font-bold mb-1 uppercase tracking-widest text-slate-500">
          🔑 Key Battle
        </p>
        <p className="text-xs text-slate-400 leading-relaxed">{analysis.key_battle}</p>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-amber-500/15 bg-amber-500/[0.06] px-4 py-3">
        <span className="text-xs text-slate-500 uppercase tracking-widest">Prediction</span>
        <span className="text-sm font-bold text-amber-400">{analysis.prediction}</span>
      </div>
    </Panel>
  )
}