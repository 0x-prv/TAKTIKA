import { supabase } from './lib/supabase'
import MatchCard from './components/MatchCard'
import { Match } from './lib/supabase'
import Link from 'next/link'

export const revalidate = 0

async function getMatches(): Promise<Match[]> {
  const { data } = await supabase
    .from('matches')
    .select('*')
    .order('start_time', { ascending: true })
  return data || []
}

export default async function Home() {
  const matches = await getMatches()

  const liveMatches = matches.filter(m => m.status === 'inprogress')
  const finishedMatches = matches.filter(m => m.status === 'finished')
  const upcomingMatches = matches.filter(m => m.status === 'prematch')

  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="px-6 py-4">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
              style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}>
              🏆
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">TAKTIKA</h1>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Fan Intelligence for the World Cup</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/leaderboard" className="text-xs font-medium hover:text-white transition"
              style={{ color: 'rgba(255,255,255,0.3)' }}>
              🏆 Leaderboard
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></div>
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>
                WORLD CUP 2026
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 flex flex-col gap-8">

        {/* Live Matches */}
        {liveMatches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
              </span>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
                Live Now
              </p>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
                {liveMatches.length} match{liveMatches.length > 1 ? 'es' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {liveMatches.map(match => (
                <MatchCard key={match.fixture_id} match={match} />
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Matches */}
        {upcomingMatches.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Upcoming
              </p>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
                {upcomingMatches.length} fixtures
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {upcomingMatches.map(match => (
                <MatchCard key={match.fixture_id} match={match} />
              ))}
            </div>
          </section>
        )}

        {/* Finished Matches */}
        {finishedMatches.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Full Time
              </p>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
                {finishedMatches.length} results
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {finishedMatches.map(match => (
                <MatchCard key={match.fixture_id} match={match} />
              ))}
            </div>
          </section>
        )}

      </div>
    </main>
  )
}