import Panel, { PanelEyebrow, PanelTile } from '../ui/Panel'

interface AIStoryCardProps {
  homeTeam: string
  awayTeam: string
  status: string
  story?: string | null
}

export default function AIStoryCard({
  homeTeam,
  awayTeam,
  status,
  story,
}: AIStoryCardProps) {
  const displayStory = story ?? "Generating AI insights..."

  return (
    <Panel className="mb-6">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">🧠</span>
        <div>
          <PanelEyebrow>Live Match Intelligence</PanelEyebrow>
          <h2 className="text-xl font-bold mt-1 text-white">AI Match Story</h2>
        </div>
      </div>

      <p className="text-slate-300 leading-8 text-[15px]">{displayStory}</p>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <PanelTile>
          <p className="text-xs text-slate-500 uppercase">Dominance</p>
          <p className="text-lg font-bold mt-2 text-white">
            {status === "live" ? homeTeam : "Balanced"}
          </p>
        </PanelTile>

        <PanelTile>
          <p className="text-xs text-slate-500 uppercase">Match Temperature</p>
          <p className="text-lg font-bold mt-2 text-amber-400">
            {status === "finished" ? "Completed" : status === "prematch" ? "Building" : "High"}
          </p>
        </PanelTile>
      </div>
    </Panel>
  )
}