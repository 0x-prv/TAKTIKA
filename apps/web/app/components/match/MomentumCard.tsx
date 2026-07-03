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
    <section
      className="rounded-2xl p-6 mb-6"
      style={{
        background: "#111827",
        border: "1px solid rgba(255,255,255,.08)",
      }}
    >
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-xl font-bold">
          ⚡ Live Momentum
        </h2>

        <span
          className="text-xs uppercase tracking-widest"
          style={{ color: "#F59E0B" }}
        >
          AI Powered
        </span>
      </div>

      {/* Home */}
      <div className="mb-6">
        <div className="flex justify-between mb-2">
          <span>{homeTeam}</span>
          <span className="font-bold" style={{ color: homeMomentum == null ? '#4b5563' : undefined }}>
            {homeMomentum == null ? '—' : `${homeMomentum}%`}
          </span>
        </div>

        <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
          {homeMomentum != null && (
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${homeMomentum}%`,
                background: "#F59E0B",
              }}
            />
          )}
        </div>
      </div>

      {/* Away */}
      <div>
        <div className="flex justify-between mb-2">
          <span>{awayTeam}</span>
          <span className="font-bold" style={{ color: awayMomentum == null ? '#4b5563' : undefined }}>
            {awayMomentum == null ? '—' : `${awayMomentum}%`}
          </span>
        </div>

        <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
          {awayMomentum != null && (
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${awayMomentum}%`,
                background: "#3B82F6",
              }}
            />
          )}
        </div>
      </div>

      <div className="mt-6 text-sm text-zinc-400 leading-7">
        {isCalculating
          ? "Waiting for AI analysis..."
          : "Momentum estimates are generated from live match events, attacking pressure, and game flow."}
      </div>
    </section>
  )
}