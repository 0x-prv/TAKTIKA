type StatsBarProps = {
  total: number
  live: number
  upcoming: number
  finished: number
}

export default function StatsBar({
  total,
  live,
  upcoming,
  finished,
}: StatsBarProps) {
  const cards = [
    {
      icon: "⚽",
      label: "Matches",
      value: total,
      color: "text-white",
    },
    {
      icon: "🔴",
      label: "Live",
      value: live,
      color: "text-red-400",
    },
    {
      icon: "⏰",
      label: "Upcoming",
      value: upcoming,
      color: "text-amber-400",
    },
    {
      icon: "🏁",
      label: "Finished",
      value: finished,
      color: "text-green-400",
    },
  ]

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="group rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-amber-400/40 hover:bg-white/[0.05]"
        >
          <div className="flex items-center justify-between">

            <span className="text-2xl">
              {card.icon}
            </span>

            <span
              className={`text-3xl font-black ${card.color}`}
            >
              {card.value}
            </span>

          </div>

          <p className="mt-4 text-xs uppercase tracking-[0.25em] text-slate-400">
            {card.label}
          </p>

        </div>
      ))}
    </section>
  )
}