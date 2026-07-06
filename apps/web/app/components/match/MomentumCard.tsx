import Panel, { PanelEyebrow, PanelTitle } from '../ui/Panel'

interface MomentumCardProps {
  homeTeam: string
  awayTeam: string
  status: string
  momentum?: number | null
}

export default function MomentumCard({
  homeTeam,
  awayTeam,
  status,
  momentum,
}: MomentumCardProps) {
  const isCalculating = momentum == null
  const homeMomentum = momentum
  const awayMomentum = momentum != null ? 100 - momentum : null

  return (
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-5">
        <PanelTitle>⚡ Live Momentum</PanelTitle>
        <PanelEyebrow>AI Powered</PanelEyebrow>
      </div>

      {/* Home */}
      <div className="mb-6">
        <div className="flex justify-between mb-2 text-white">
          <span>{homeTeam}</span>
          <span className="font-bold" style={{ color: homeMomentum == null ? '#71717a' : undefined }}>
            {homeMomentum == null ? '—' : `${homeMomentum}%`}
          </span>
        </div>
        <div className="h-3 rounded-full bg-white/10 overflow-hidden">
          {homeMomentum != null && (
            <div className="h-full rounded-full bg-amber-500 transition-all duration-700" style={{ width: `${homeMomentum}%` }} />
          )}
        </div>
      </div>

      {/* Away — unified to amber/60 instead of blue, to match the single-accent
          color language used everywhere else in the app for "the other side" */}
      <div>
        <div className="flex justify-between mb-2 text-white">
          <span>{awayTeam}</span>
          <span className="font-bold" style={{ color: awayMomentum == null ? '#71717a' : undefined }}>
            {awayMomentum == null ? '—' : `${awayMomentum}%`}
          </span>
        </div>
        <div className="h-3 rounded-full bg-white/10 overflow-hidden">
          {awayMomentum != null && (
            <div className="h-full rounded-full bg-amber-500/50 transition-all duration-700" style={{ width: `${awayMomentum}%` }} />
          )}
        </div>
      </div>

      <p className="mt-6 text-sm text-slate-400 leading-7">
        {isCalculating
          ? "Waiting for AI analysis..."
          : "Momentum estimates are generated from live match events, attacking pressure, and game flow."}
      </p>
    </Panel>
  )
}