  'use client'

  import { useState, useEffect } from 'react'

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
      <div className="rounded-xl px-5 py-6 mb-6" style={{ background: '#0d0d0d', border: '1px solid #1a1a1a' }}>
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
            🤖 AI Tactical Analysis
          </span>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-amber-500 border-t-transparent animate-spin"></div>
          <p className="text-xs text-zinc-500">Generating tactical breakdown...</p>
        </div>
      </div>
    )

    if (error || !analysis) return null

    const confidenceColor = {
      'High': '#10B981',
      'Medium': '#F59E0B',
      'Low': '#EF4444',
    }[analysis.confidence] || '#F59E0B'

    return (
      <div className="rounded-xl mb-6 overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
        {/* Header */}
        <div className="px-5 py-3 flex items-center justify-between" style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}>
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
            🤖 AI Tactical Analysis
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Confidence:</span>
            <span className="text-xs font-bold" style={{ color: confidenceColor }}>
              {analysis.confidence}
            </span>
          </div>
        </div>

        <div className="px-5 py-4" style={{ background: '#0a0a0a' }}>
          {/* Verdict */}
          <p className="text-sm font-semibold text-white leading-relaxed mb-4 pb-4" style={{ borderBottom: '1px solid #1a1a1a' }}>
            "{analysis.verdict}"
          </p>

          {/* Teams breakdown */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="rounded-lg p-3" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
              <p className="text-xs font-bold mb-2 uppercase tracking-widest" style={{ color: '#F59E0B' }}>
                {homeTeam}
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed">{analysis.home_strengths}</p>
            </div>
            <div className="rounded-lg p-3" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
              <p className="text-xs font-bold mb-2 uppercase tracking-widest" style={{ color: '#F59E0B' }}>
                {awayTeam}
              </p>
              <p className="text-xs text-zinc-400 leading-relaxed">{analysis.away_strengths}</p>
            </div>
          </div>

          {/* Key battle */}
          <div className="rounded-lg p-3 mb-4" style={{ background: '#111', border: '1px solid #1a1a1a' }}>
            <p className="text-xs font-bold mb-1 uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
              🔑 Key Battle
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">{analysis.key_battle}</p>
          </div>

          {/* Prediction */}
          <div className="flex items-center justify-between rounded-lg px-4 py-3" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
            <span className="text-xs text-zinc-500 uppercase tracking-widest">Prediction</span>
            <span className="text-sm font-bold" style={{ color: '#F59E0B' }}>{analysis.prediction}</span>
          </div>
        </div>
      </div>
    )
  }