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
    <section
      className="rounded-2xl p-6 mb-6"
      style={{
        background: "#111827",
        border: "1px solid rgba(255,255,255,.08)",
      }}
    >
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold">
          👀 What To Watch Next
        </h2>

        <span
          className="text-xs uppercase tracking-widest"
          style={{ color: "#F59E0B" }}
        >
          Live AI
        </span>
      </div>

      <div className="space-y-4">
        {insights.map((item, index) => (
          <div
            key={index}
            className="rounded-xl p-4 flex gap-3"
            style={{
              background: "#0b1220",
              border: "1px solid rgba(255,255,255,.05)",
            }}
          >
            <span className="text-lg">⚡</span>

            <p className="text-sm text-zinc-300 leading-7">
              {item}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}