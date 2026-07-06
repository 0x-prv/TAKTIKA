import Panel, { PanelEyebrow, PanelTitle, PanelTile } from '../ui/Panel'

interface TacticalBreakdownCardProps {
  homeTeam: string
  awayTeam: string
  status: string
  tactical?: string | null
  recommendation?: string | null
  confidence?: number | null
}

export default function TacticalBreakdownCard({
  homeTeam,
  awayTeam,
  status,
  tactical,
  recommendation,
  confidence: confidenceProp,
}: TacticalBreakdownCardProps) {
  const analysis = tactical ?? "Generating AI insights..."

  const confidence =
    confidenceProp ??
    (status === "prematch"
      ? 76
      : status === "finished"
      ? 98
      : 89)

  const recommendationText = recommendation ?? "Analyzing match momentum..."

  return (
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-6">
        <PanelTitle>🧠 AI Tactical Breakdown</PanelTitle>
        <PanelEyebrow>Live Analysis</PanelEyebrow>
      </div>

      <PanelTile className="mb-5">
        <p className="text-sm leading-7 text-slate-300">{analysis}</p>
      </PanelTile>

      <div className="mb-3 flex justify-between text-sm">
        <span className="text-slate-400">AI Confidence</span>
        <span className="font-bold text-white">{confidence}%</span>
      </div>

      <div className="h-3 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${confidence}%`, background: "linear-gradient(90deg,#F59E0B,#FBBF24)" }}
        />
      </div>

      <div className="mt-6 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
        <p className="text-xs uppercase tracking-widest mb-2 text-amber-400">
          AI Recommendation
        </p>
        <p className="text-sm leading-7 text-slate-300">
          {recommendationText}
        </p>
      </div>
    </Panel>
  )
}