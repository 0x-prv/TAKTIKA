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
    <section
      className="rounded-2xl p-6 mb-6"
      style={{
        background: "linear-gradient(180deg,#111827,#0f172a)",
        border: "1px solid rgba(255,255,255,.08)",
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">🧠</span>

        <div>
          <p
            className="text-xs uppercase tracking-[0.25em]"
            style={{ color: "#F59E0B" }}
          >
            Live Match Intelligence
          </p>

          <h2 className="text-xl font-bold mt-1">
            AI Match Story
          </h2>
        </div>
      </div>

      <p className="text-zinc-300 leading-8 text-[15px]">
        {displayStory}
      </p>

      <div className="grid grid-cols-2 gap-3 mt-6">

        <div
          className="rounded-xl p-4"
          style={{
            background: "#0b1220",
            border: "1px solid rgba(255,255,255,.05)",
          }}
        >
          <p className="text-xs text-zinc-500 uppercase">
            Dominance
          </p>

          <p className="text-lg font-bold mt-2">
            {status === "live" ? homeTeam : "Balanced"}
          </p>
        </div>

        <div
          className="rounded-xl p-4"
          style={{
            background: "#0b1220",
            border: "1px solid rgba(255,255,255,.05)",
          }}
        >
          <p className="text-xs text-zinc-500 uppercase">
            Match Temperature
          </p>

          <p
            className="text-lg font-bold mt-2"
            style={{ color: "#F59E0B" }}
          >
            {status === "finished"
              ? "Completed"
              : status === "prematch"
              ? "Building"
              : "High"}
          </p>
        </div>

      </div>
    </section>
  )
}