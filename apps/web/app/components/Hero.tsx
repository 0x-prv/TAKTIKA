import Link from "next/link";
import CountdownTimer from "./CountdownTimer";
import { Match } from "../lib/supabase";

type HeroProps = {
  match?: Match;
};

export default function Hero({ match }: HeroProps) {
  if (!match) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-slate-900 via-[#111827] to-[#0B1020] p-8">

      {/* Background Glow */}
      <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="absolute -bottom-32 -left-24 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

      <div className="relative z-10">

        {/* Badge */}

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-amber-400">

          🏆 Featured Match

        </div>

        <div className="mt-6 grid gap-8 lg:grid-cols-2">

          {/* Left */}

          <div>

            <p className="text-sm uppercase tracking-[0.3em] text-slate-400">
              FIFA WORLD CUP 2026
            </p>

            <h2 className="mt-3 text-4xl font-black leading-tight text-white">
              {match.home_team}
            </h2>

            <div className="my-4 flex items-center gap-4">

              <div className="h-px flex-1 bg-white/10" />

              <span className="text-lg font-bold text-amber-400">
                VS
              </span>

              <div className="h-px flex-1 bg-white/10" />

            </div>

            <h2 className="text-4xl font-black leading-tight text-white">
              {match.away_team}
            </h2>

            <div className="mt-8 flex items-center gap-4">

              <div className="rounded-xl border border-white/10 bg-white/5 px-5 py-4">

                <p className="text-[11px] uppercase tracking-widest text-slate-400">
                  Starts In
                </p>

                {match.start_time && (
                  <CountdownTimer startTime={match.start_time} />
                )}

              </div>

              <Link
                href={`/match/${match.fixture_id}`}
                className="rounded-xl bg-amber-500 px-6 py-4 text-sm font-bold text-black transition hover:scale-105 hover:bg-amber-400"
              >
                View Match →
              </Link>

            </div>

          </div>

          {/* Right */}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">

            <div className="flex items-center justify-between">

              <h3 className="font-bold text-white">
                AI Prediction
              </h3>

              <span className="rounded-full bg-green-500/20 px-3 py-1 text-xs font-semibold text-green-400">
                HIGH
              </span>

            </div>

            <div className="mt-8">

              <div className="mb-5">

                <div className="mb-2 flex justify-between text-sm">

                  <span>{match.home_team}</span>

                  <span>72%</span>

                </div>

                <div className="h-2 rounded-full bg-white/10">

                  <div
                    className="h-2 rounded-full bg-amber-500"
                    style={{ width: "72%" }}
                  />

                </div>

              </div>

              <div className="mb-5">

                <div className="mb-2 flex justify-between text-sm">

                  <span>Draw</span>

                  <span>18%</span>

                </div>

                <div className="h-2 rounded-full bg-white/10">

                  <div
                    className="h-2 rounded-full bg-slate-500"
                    style={{ width: "18%" }}
                  />

                </div>

              </div>

              <div>

                <div className="mb-2 flex justify-between text-sm">

                  <span>{match.away_team}</span>

                  <span>10%</span>

                </div>

                <div className="h-2 rounded-full bg-white/10">

                  <div
                    className="h-2 rounded-full bg-red-500"
                    style={{ width: "10%" }}
                  />

                </div>

              </div>

            </div>

            <div className="mt-8 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4">

              <p className="text-xs uppercase tracking-widest text-amber-300">
                AI Insight
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                {match.home_team} enters this fixture with stronger momentum
                based on recent performances and current market odds.
              </p>

            </div>

          </div>

        </div>

      </div>

    </section>
  );
}