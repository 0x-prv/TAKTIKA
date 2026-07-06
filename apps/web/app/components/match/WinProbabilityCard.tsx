import Panel, { PanelEyebrow, PanelTitle } from '../ui/Panel'

interface WinProbabilityCardProps {
  homeTeam: string
  awayTeam: string
  status: string
  home?: number | null
  draw?: number | null
  away?: number | null
}

export default function WinProbabilityCard({
  homeTeam,
  awayTeam,
  status,
  home,
  draw,
  away,
}: WinProbabilityCardProps) {
  const isCalculating = home == null || draw == null || away == null

  const Row = ({
    label,
    value,
  }: {
    label: string
    value: number | null
  }) => (
    <div className="mb-5">
      <div className="flex justify-between mb-2 text-white">
        <span className="text-sm font-medium">{label}</span>
        <span className="font-bold" style={{ color: value == null ? '#71717a' : undefined }}>
          {value == null ? '—' : `${value}%`}
        </span>
      </div>

      <div className="h-3 rounded-full bg-white/10 overflow-hidden">
        {value != null && (
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{ width: `${value}%`, background: 'linear-gradient(90deg,#F59E0B,#FBBF24)' }}
          />
        )}
      </div>
    </div>
  )

  return (
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-6">
        <PanelTitle>📈 Win Probability</PanelTitle>
        <PanelEyebrow>AI Estimate</PanelEyebrow>
      </div>

      <Row label={homeTeam} value={home ?? null} />
      <Row label="Draw" value={draw ?? null} />
      <Row label={awayTeam} value={away ?? null} />

      <p className="text-sm text-slate-400 leading-7 mt-2">
        {isCalculating
          ? "Waiting for AI analysis..."
          : "Updated dynamically as match events unfold."}
      </p>
    </Panel>
  )
}