import Link from "next/link";
import CountdownTimer from "../CountdownTimer";
import { Prediction } from "../../lib/predict";
import { Match } from "../../lib/supabase";


type HeroProps = {
  match?: Match;
  prediction?: Prediction | null;
};

export default function Hero({ match, prediction }: HeroProps) {
  if (!match) return null;

  const isLive = match.status === "inprogress";
  const isFinished = match.status === "finished";
  const isPrematch = !isLive && !isFinished;

  const homeWon = isFinished && (match.home_score ?? 0) > (match.away_score ?? 0);
  const awayWon = isFinished && (match.away_score ?? 0) > (match.home_score ?? 0);

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-[#111827] to-[#0B1020] p-8">

      {/* Background Glow */}
      <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="relative z-10">

        {/* Badge */}
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-widest ${
            isLive
              ? "border-red-500/30 bg-red-500/10 text-red-400"
              : isFinished
              ? "border-white/20 bg-white/5 text-slate-300"
              : "border-amber-500/30 bg-amber-500/10 text-amber-400"
          }`}
        >
          {isLive && (
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-400"></span>
            </span>
          )}
          {isLive ? "Live Now" : isFinished ? "Final Result" : "🏆 Featured Match"}
        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">

          {/* Left */}
          <div>

            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">
              FIFA WORLD CUP 2026
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Real-time scores, odds, and match events powered by <span className="text-amber-400/80 font-medium">TxLine</span>.
            </p>

            <h2 className={`mt-3 text-4xl font-black leading-tight ${homeWon ? "text-white" : isFinished ? "text-white/50" : "text-white"}`}>
              {match.home_team}
            </h2>

            <div className="my-4 flex items-center gap-4">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-lg font-bold text-amber-400">VS</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <h2 className={`text-4xl font-black leading-tight ${awayWon ? "text-white" : isFinished ? "text-white/50" : "text-white"}`}>
              {match.away_team}
            </h2>

            {(isLive || isFinished) && (
              <div className="mt-6 flex items-center gap-3">
                <p className="text-5xl font-black tabular-nums text-white">
                  {match.home_score ?? 0}
                  <span className="mx-2 font-light text-white/20">:</span>
                  {match.away_score ?? 0}
                </p>
                {isLive && (
                  <span className="text-sm font-bold uppercase tracking-widest text-amber-400">
                    {match.minute ? `${match.minute}'` : "LIVE"}
                  </span>
                )}
                {isFinished && (
                  <span className="text-sm font-semibold uppercase tracking-widest text-slate-400">
                    FT
                  </span>
                )}
              </div>
            )}

            <div className="mt-8 flex items-center gap-4">

              {isPrematch && (
                <div className="rounded-xl border border-white/10 bg-white/5 px-5 py-4">
                  <p className="text-[11px] uppercase tracking-widest text-slate-400">
                    Starts In
                  </p>
                  {match.start_time && (
                    <CountdownTimer startTime={match.start_time} />
                  )}
                </div>
              )}

              <Link
                href={`/match/${match.fixture_id}`}
                className="rounded-xl bg-amber-500 px-6 py-4 text-sm font-bold text-black transition hover:scale-105 hover:bg-amber-400"
              >
                {isLive ? "Watch Live →" : isFinished ? "View Recap →" : "View Match →"}
              </Link>

            </div>

          </div>

          {/* Right */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">

            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white">AI Prediction</h3>
              {prediction && (
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    prediction.confidence === "HIGH"
                      ? "bg-green-500/20 text-green-400"
                      : prediction.confidence === "MEDIUM"
                      ? "bg-amber-500/20 text-amber-400"
                      : "bg-slate-500/20 text-slate-400"
                  }`}
                >
                  {prediction.confidence}
                </span>
              )}
            </div>

            {prediction ? (
              <>
                <div className="mt-8">

                  <div className="mb-5">
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{match.home_team}</span>
                      <span>{prediction.homePercent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-2 rounded-full bg-amber-500" style={{ width: `${prediction.homePercent}%` }} />
                    </div>
                  </div>

                  <div className="mb-5">
                    <div className="mb-2 flex justify-between text-sm">
                      <span>Draw</span>
                      <span>{prediction.drawPercent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-2 rounded-full bg-slate-500" style={{ width: `${prediction.drawPercent}%` }} />
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 flex justify-between text-sm">
                      <span>{match.away_team}</span>
                      <span>{prediction.awayPercent}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div className="h-2 rounded-full bg-red-500" style={{ width: `${prediction.awayPercent}%` }} />
                    </div>
                  </div>

                </div>

                <div className="mt-8 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">
                  <p className="text-xs uppercase tracking-widest text-amber-300">
                    AI Insight
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {prediction.insight}
                  </p>
                </div>
              </>
            ) : (
              <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="text-sm leading-6 text-slate-400">
                  Odds not yet available for this fixture — check back closer to kickoff.
                </p>
              </div>
            )}

          </div>

        </div>

      </div>

    </section>
  );
}