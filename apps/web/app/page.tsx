import { supabase } from './lib/supabase'
import MatchCard from './components/home/MatchCard'
import { Match } from './lib/supabase'
import Link from 'next/link'
import Hero from "./components/home/Hero";
import StatsBar from "./components/home/StatsBar";
import AIChat from './components/AIChat'
import { getMatchPrediction } from './lib/predict'
import AgentTeaser from './components/agent/AgentTeaser'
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
  const upcomingMatches = matches.filter(m => m.status === 'prematch')
  const finishedMatches = matches.filter(m => m.status === 'finished').reverse().slice(0, 3)
  const featuredMatch = liveMatches[0] || upcomingMatches[0]
const prediction = featuredMatch ? await getMatchPrediction(featuredMatch) : null

  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }} className="px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base font-black"
              style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}>
              T
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white">TAKTIKA</h1>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Fan Intelligence for the World Cup</p>
            </div>
          </div>
  <div className="flex items-center gap-5">
            <Link href="/leaderboard" className="text-xs font-medium hover:text-white transition flex items-center gap-1.5"
              style={{ color: 'rgba(255,255,255,0.4)' }}>
              🏆 <span>Leaderboard</span>
            </Link>
            <div className="hidden sm:flex items-center gap-1.5 rounded-full border px-3 py-1"
              style={{ borderColor: 'rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.08)' }}>
              <span className="text-xs">⚡</span>
              <span className="text-xs font-semibold" style={{ color: '#F59E0B' }}>Live Data</span>
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>•</span>
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>Powered by TxLine</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#F59E0B' }}></div>
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>
                World Cup 2026
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col gap-10">

  <Hero match={featuredMatch} prediction={prediction} />
  <AgentTeaser />
<StatsBar
  total={matches.length}
  live={liveMatches.length}
  upcoming={upcomingMatches.length}
  finished={finishedMatches.length}
/>
        {/* Live */}
        {liveMatches.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-4">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#F59E0B' }}></span>
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#F59E0B' }}></span>
              </span>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>Live Now</p>
              <span className="text-xs ml-1" style={{ color: 'rgba(255,255,255,0.2)' }}>{liveMatches.length} match{liveMatches.length > 1 ? 'es' : ''}</span>
            </div>
            <div className="flex flex-col gap-2">
              {liveMatches.map(match => <MatchCard key={match.fixture_id} match={match} />)}
            </div>
          </section>
        )}

        {/* Upcoming */}
        {upcomingMatches.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Upcoming</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>{upcomingMatches.length} fixtures</p>
            </div>
            <div className="flex flex-col gap-2">
              {upcomingMatches.map(match => <MatchCard key={match.fixture_id} match={match} />)}
            </div>
          </section>
        )}

        {/* Finished */}
        {finishedMatches.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.3)' }}>Results</p>
              <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>{finishedMatches.length} matches</p>
            </div>
            <div className="flex flex-col gap-2">
              {finishedMatches.map(match => <MatchCard key={match.fixture_id} match={match} />)}
            </div>
          </section>
        )}

     </div>

      <footer className="border-t px-6 py-6 text-center" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
          Live sports data powered by <span className="font-semibold" style={{ color: 'rgba(245,158,11,0.8)' }}>TxLine</span>.
          {' '}AI analysis by <span className="font-semibold text-white/60">TAKTIKA</span>.
        </p>
      </footer>

      <AIChat />
    </main>
  )
}