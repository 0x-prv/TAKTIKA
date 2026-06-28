import { supabase } from '../lib/supabase'
import Link from 'next/link'

export const revalidate = 0

async function getLeaderboard() {
  const { data } = await supabase
    .from('predictions')
    .select('nickname, fixture_id, vote')
    .not('nickname', 'is', null)

  if (!data) return []

  // Get finished matches
  const { data: matches } = await supabase
    .from('matches')
    .select('fixture_id, status, home_score, away_score')
    .eq('status', 'finished')

  if (!matches || matches.length === 0) return []

  // Calculate correct votes per nickname
  const scores: Record<string, { correct: number; total: number }> = {}

  for (const prediction of data) {
    const match = matches.find(m => m.fixture_id === prediction.fixture_id)
    if (!match || !prediction.nickname) continue

    if (!scores[prediction.nickname]) {
      scores[prediction.nickname] = { correct: 0, total: 0 }
    }

    scores[prediction.nickname].total += 1

    // Determine actual result
    const homeScore = match.home_score ?? 0
    const awayScore = match.away_score ?? 0
    let result: string
    if (homeScore > awayScore) result = 'home'
    else if (awayScore > homeScore) result = 'away'
    else result = 'draw'

    if (prediction.vote === result) {
      scores[prediction.nickname].correct += 1
    }
  }

  // Sort by correct predictions
  return Object.entries(scores)
    .map(([nickname, s]) => ({
      nickname,
      correct: s.correct,
      total: s.total,
      accuracy: Math.round((s.correct / s.total) * 100),
    }))
    .sort((a, b) => b.correct - a.correct || b.accuracy - a.accuracy)
    .slice(0, 20)
}

export default async function LeaderboardPage() {
  const leaderboard = await getLeaderboard()

  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      {/* Nav */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="px-6 py-4 flex items-center justify-between">
        <Link href="/" className="text-zinc-600 text-sm hover:text-white transition">
          ← All Matches
        </Link>
        <span className="text-xs text-zinc-700 uppercase tracking-widest">World Cup 2026</span>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-black tracking-tight">🏆 Leaderboard</h1>
          <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Top fan predictors this tournament
          </p>
        </div>

        {leaderboard.length === 0 ? (
          <div className="rounded-xl py-16 text-center" style={{ border: '1px solid #1f1f1f', background: '#0d0d0d' }}>
            <p className="text-3xl mb-3">⏳</p>
            <p className="text-sm text-zinc-500">No results yet</p>
            <p className="text-xs text-zinc-700 mt-1">Leaderboard updates after matches finish</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {leaderboard.map((entry, i) => (
              <div key={entry.nickname} className="rounded-xl px-5 py-4 flex items-center gap-4"
                style={{
                  background: i === 0 ? 'rgba(245,158,11,0.08)' : 'rgba(255,255,255,0.03)',
                  border: i === 0 ? '1px solid rgba(245,158,11,0.3)' : '1px solid rgba(255,255,255,0.05)',
                }}>
                {/* Rank */}
                <div className="w-8 text-center">
                  {i === 0 ? <span className="text-xl">🥇</span>
                    : i === 1 ? <span className="text-xl">🥈</span>
                    : i === 2 ? <span className="text-xl">🥉</span>
                    : <span className="text-sm font-bold text-zinc-600">#{i + 1}</span>}
                </div>

                {/* Nickname */}
                <div className="flex-1">
                  <p className="font-bold text-sm text-white">{entry.nickname}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {entry.total} {entry.total === 1 ? 'prediction' : 'predictions'}
                  </p>
                </div>

                {/* Stats */}
                <div className="text-right">
                  <p className="font-black text-lg" style={{ color: '#F59E0B' }}>
                    {entry.correct}
                  </p>
                  <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                    {entry.accuracy}% accurate
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}