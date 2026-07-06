import Panel, { PanelEyebrow, PanelTitle, PanelTile } from '../ui/Panel'

interface WhatToWatchCardProps {
  homeTeam: string
  awayTeam: string
  status: string
  watchNext?: string[] | null
}

export default function WhatToWatchCard({
  homeTeam,
  awayTeam,
  status,
  watchNext,
}: WhatToWatchCardProps) {
  const insights =
    watchNext && watchNext.length > 0
      ? watchNext
      : ["Generating AI insights..."]

  return (
    <Panel className="mb-6">
      <div className="flex items-center justify-between mb-5">
        <PanelTitle>👀 What To Watch Next</PanelTitle>
        <PanelEyebrow>Live AI</PanelEyebrow>
      </div>

      <div className="space-y-4">
        {insights.map((item, index) => (
          <PanelTile key={index} className="flex gap-3">
            <span className="text-lg">⚡</span>
            <p className="text-sm text-slate-300 leading-7">{item}</p>
          </PanelTile>
        ))}
      </div>
    </Panel>
  )
}