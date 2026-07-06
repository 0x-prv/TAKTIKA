import Panel, { PanelEyebrow } from '../ui/Panel'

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
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <PanelEyebrow>🧠 Crowd vs Market</PanelEyebrow>
        <span className="text-xs text-slate-500">
          {totalVotes} {totalVotes === 1 ? 'fan' : 'fans'} voted
        </span>
      </div>

      {/* Legend — indigo kept intentionally, this is a two-series chart legend
          (Fans vs Market), not an arbitrary one-off color like the old
          Momentum away-bar was. */}
      <div className="flex items-center gap-4 mb-4">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-2 rounded-full" style={{ background: '#6366F1' }}></div>
          <span className="text-xs text-slate-400">Fans</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-2 rounded-full bg-amber-500"></div>
          <span className="text-xs text-slate-400">Market</span>
        </div>
      </div>

      <div className="flex flex-col gap-5">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white/80">{row.label}</span>
              <div className="flex items-center gap-3">
                <span className="text-xs font-bold" style={{ color: '#6366F1' }}>{row.fan}%</span>
                <span className="text-xs text-slate-600">vs</span>
                <span className="text-xs font-bold text-amber-400">{row.market}%</span>
              </div>
            </div>

            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs w-10 shrink-0 text-slate-500">Fans</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/10">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${row.fan}%`, background: '#6366F1', transition: 'width 0.7s ease' }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs w-10 shrink-0 text-slate-500">Mkt</span>
              <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/10">
                <div
                  className="h-full rounded-full bg-amber-500"
                  style={{ width: `${row.market}%`, transition: 'width 0.7s ease' }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-indigo-500/15 bg-indigo-500/[0.06] px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: '#6366F1' }}>
          💡 AI Insight
        </p>
        <p className="text-xs leading-relaxed text-white/60">
          {insight}
        </p>
      </div>
    </Panel>
  )
}