'use client'

function oddsToImpliedProbability(odds: number): number {
  if (!odds || odds <= 0) return 0
  return Math.round((1 / odds) * 100)
}

export default function CrowdVsMarket({
  homeTeam,
  awayTeam,
  fanHomePct,
  fanDrawPct,
  fanAwayPct,
  oddsHome,
  oddsDraw,
  oddsAway,
  totalVotes,
}: {
  homeTeam: string
  awayTeam: string
  fanHomePct: number
  fanDrawPct: number
  fanAwayPct: number
  oddsHome: number | null
  oddsDraw: number | null
  oddsAway: number | null
  totalVotes: number
}) {
  if (totalVotes === 0 || !oddsHome) return null

  const marketHome = oddsToImpliedProbability(oddsHome)
  const marketDraw = oddsToImpliedProbability(oddsDraw ?? 0)
  const marketAway = oddsToImpliedProbability(oddsAway ?? 0)

  const rows = [
    { label: homeTeam, fan: fanHomePct, market: marketHome },
    { label: 'Draw', fan: fanDrawPct, market: marketDraw },
    { label: awayTeam, fan: fanAwayPct, market: marketAway },
  ]

  const biggest = rows.reduce((max, r) =>
    Math.abs(r.fan - r.market) > Math.abs(max.fan - max.market) ? r : max
  )
  const fanHigher = biggest.fan > biggest.market
  const gap = Math.abs(biggest.fan - biggest.market)
  const insight = gap >= 10
    ? `Fans are ${fanHigher ? 'more' : 'less'} confident in ${biggest.label} than the market — a ${gap}% gap. ${fanHigher ? 'Can the crowd outsmart the bookmakers?' : 'The market knows something fans don\'t.'}`
    : `Fans and the market are mostly aligned on this one. No major disagreement detected.`

  return (
    <div className="rounded-xl mb-6 overflow-hidden" style={{ border: '1px solid #1f1f1f' }}>
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between" style={{ background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid #1f1f1f' }}>
        <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
          🧠 Crowd vs Market
        </span>
        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
          {totalVotes} {totalVotes === 1 ? 'fan' : 'fans'} voted
        </span>
      </div>

      <div className="px-5 py-4" style={{ background: '#0d0d0d' }}>
        {/* Legend */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-2 rounded-full" style={{ background: '#6366F1' }}></div>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Fans</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-2 rounded-full" style={{ background: '#F59E0B' }}></div>
            <span className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Market</span>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {rows.map((row) => (
            <div key={row.label}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold" style={{ color: 'rgba(255,255,255,0.8)' }}>
                  {row.label}
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold" style={{ color: '#6366F1' }}>{row.fan}%</span>
                  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>vs</span>
                  <span className="text-xs font-bold" style={{ color: '#F59E0B' }}>{row.market}%</span>
                </div>
              </div>

              {/* Fans bar */}
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-xs w-10 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }}>Fans</span>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: '#1a1a1a' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${row.fan}%`, background: '#6366F1', transition: 'width 0.7s ease' }}
                  />
                </div>
              </div>

              {/* Market bar */}
              <div className="flex items-center gap-2">
                <span className="text-xs w-10 shrink-0" style={{ color: 'rgba(255,255,255,0.25)' }}>Mkt</span>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: '#1a1a1a' }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${row.market}%`, background: '#F59E0B', transition: 'width 0.7s ease' }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* AI Insight */}
        <div className="mt-4 rounded-lg px-4 py-3" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#6366F1' }}>
            💡 AI Insight
          </p>
          <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.6)' }}>
            {insight}
          </p>
        </div>
      </div>
    </div>
  )
}