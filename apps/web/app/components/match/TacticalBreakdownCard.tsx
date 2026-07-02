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
    <section
      className="rounded-2xl p-6 mb-6"
      style={{
        background: "#111827",
        border: "1px solid rgba(255,255,255,.08)",
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">
          🧠 AI Tactical Breakdown
        </h2>

        <span
          className="text-xs uppercase tracking-widest"
          style={{ color: "#F59E0B" }}
        >
          Live Analysis
        </span>
      </div>

      <div
        className="rounded-xl p-5 mb-5"
        style={{
          background: "#0b1220",
          border: "1px solid rgba(255,255,255,.05)",
        }}
      >
        <p className="text-sm leading-7 text-zinc-300">
          {analysis}
        </p>
      </div>

      <div className="mb-3 flex justify-between text-sm">
        <span className="text-zinc-400">
          AI Confidence
        </span>

        <span className="font-bold">
          {confidence}%
        </span>
      </div>

      <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${confidence}%`,
            background:
              "linear-gradient(90deg,#F59E0B,#FBBF24)",
          }}
        />
      </div>

      <div
        className="mt-6 rounded-xl p-4"
        style={{
          background: "rgba(245,158,11,.08)",
          border: "1px solid rgba(245,158,11,.2)",
        }}
      >
        <p className="text-xs uppercase tracking-widest mb-2 text-amber-400">
          AI Recommendation
        </p>

      <p className="text-sm leading-7 text-zinc-300">
  {recommendationText}
</p>
      </div>
    </section>
  )
}