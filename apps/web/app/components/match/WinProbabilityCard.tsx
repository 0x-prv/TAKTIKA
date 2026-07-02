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

  const probabilities = {
    home: home ?? 33,
    draw: draw ?? 34,
    away: away ?? 33,
  }

  const Row = ({
    label,
    value,
  }: {
    label: string
    value: number
  }) => (
    <div className="mb-5">
      <div className="flex justify-between mb-2">
        <span className="text-sm font-medium">{label}</span>
        <span className="font-bold">{value}%</span>
      </div>

      <div className="h-3 rounded-full bg-zinc-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{
            width: `${value}%`,
            background: "linear-gradient(90deg,#F59E0B,#FBBF24)",
          }}
        />
      </div>
    </div>
  )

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
          📈 Win Probability
        </h2>

        <span
          className="text-xs uppercase tracking-widest"
          style={{ color: "#F59E0B" }}
        >
          AI Estimate
        </span>
      </div>

      <Row
        label={homeTeam}
        value={probabilities.home}
      />

      <Row
        label="Draw"
        value={probabilities.draw}
      />

      <Row
        label={awayTeam}
        value={probabilities.away}
      />

      <p className="text-sm text-zinc-400 leading-7 mt-2">
        {isCalculating
          ? "Calculating win probability from live odds..."
          : "Updated dynamically as match events unfold."}
      </p>
    </section>
  )
}