import { supabase } from '../../lib/supabase'
import { Match, MatchEvent } from '../../lib/supabase'
import MatchFeed from '../../components/MatchFeed'
import AIAnalysis from '../../components/AIAnalysis'
import PulsePredictions from '../../components/PulsePredictions'
import PostMatchDebrief from '../../components/PostMatchDebrief'
import { getFlagUrl } from '../../lib/flags'
import { notFound } from 'next/navigation'
import Navbar from '../../components/Navbar'
import MatchReplay from '../../components/MatchReplay'
import AIChat from '../../components/AIChat'
import CrowdVsMarket from '../../components/CrowdVsMarket'
import AIStoryCard from "../../components/AIStoryCard";
import MomentumCard from "../../components/MomentumCard";
import WhatToWatchCard from "@/app/components/WhatToWatchCard";
import WinProbabilityCard from "@/app/components/WinProbabilityCard";
import TacticalBreakdownCard from "@/app/components/TacticalBreakdownCard";
export const revalidate = 0

interface MatchInsight {
  fixture_id: number
  story: string | null
  momentum: number | null
  home_win: number | null
  draw: number | null
  away_win: number | null
  watch_next: string[] | null
  tactical: string | null
  recommendation: string | null   // ← BAGO
  confidence: number | null        // ← BAGO
}

async function getMatch(id: string): Promise<Match | null> {
  const { data } = await supabase
    .from('matches')
    .select('*')
    .eq('fixture_id', id)
    .single()
  return data
}

async function getEvents(id: string): Promise<MatchEvent[]> {
  const { data } = await supabase
    .from('match_events')
    .select('*')
    .eq('fixture_id', id)
    .order('created_at', { ascending: false })
    .limit(50)
  return data || []
}

async function getVoteCounts(fixtureId: number) {
  const { data } = await supabase
    .from('predictions')
    .select('vote')
    .eq('fixture_id', fixtureId)
  if (!data) return { home: 0, draw: 0, away: 0, total: 0 }
  const home = data.filter(d => d.vote === 'home').length
  const draw = data.filter(d => d.vote === 'draw').length
  const away = data.filter(d => d.vote === 'away').length
  return { home, draw, away, total: data.length }
}

async function getInsights(fixtureId: number): Promise<MatchInsight | null> {
  const { data, error } = await supabase
    .from('match_insights')
    .select('*')
    .eq('fixture_id', fixtureId)
    .maybeSingle()
  
  if (error) {
    console.log("🔍 DEBUG getInsights ERROR:", error)
  }
  
  return data
}

export default async function MatchPage({ params }: { params: { id: string } }) {
  const match = await getMatch(params.id)
  if (!match) notFound()
  const events = await getEvents(params.id)
  const votes = await getVoteCounts(match.fixture_id)
 console.log("🔍 DEBUG match.fixture_id:", match.fixture_id, typeof match.fixture_id)
const insight = await getInsights(match.fixture_id)
console.log("🔍 DEBUG insight:", insight)
  const isLive = match.status === 'inprogress'

  const total = votes.total || 1
  const fanHomePct = Math.round((votes.home / total) * 100)
  const fanDrawPct = Math.round((votes.draw / total) * 100)
  const fanAwayPct = Math.round((votes.away / total) * 100)

  return (
    <main className="min-h-screen text-white" style={{ background: '#0a0f1e' }}>
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 py-8">
        <AIStoryCard
          homeTeam={match.home_team}
          awayTeam={match.away_team}
          status={match.status}
          story={insight?.story}
        />

        <MomentumCard
          homeTeam={match.home_team}
          awayTeam={match.away_team}
          status={match.status}
          momentum={insight?.momentum}
        />

        <WinProbabilityCard
          homeTeam={match.home_team}
          awayTeam={match.away_team}
          status={match.status}
          home={insight?.home_win}
          draw={insight?.draw}
          away={insight?.away_win}
        />
        <WhatToWatchCard
          homeTeam={match.home_team}
          awayTeam={match.away_team}
          status={match.status}
          watchNext={insight?.watch_next}
        />
        <TacticalBreakdownCard
  homeTeam={match.home_team}
  awayTeam={match.away_team}
  status={match.status}
  tactical={insight?.tactical}
  recommendation={insight?.recommendation}   // ← BAGO
  confidence={insight?.confidence}            // ← BAGO
/>
        {/* Match Hero Card */}
        <div className="rounded-2xl mb-8 overflow-hidden" style={{
          background: 'linear-gradient(160deg, #111 0%, #0d0d0d 100%)',
          border: '1px solid #1f1f1f'
        }}>
          {/* Status bar */}
          <div className="px-6 pt-5 flex items-center justify-between">
            <span className="text-xs text-zinc-600 uppercase tracking-widest font-medium">
              Group Stage
            </span>
            {isLive ? (
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#F59E0B' }}></span>
                  <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#F59E0B' }}></span>
                </span>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>Live</span>
              </div>
            ) : (
              <span className="text-xs text-zinc-600 uppercase tracking-widest">
                {match.status === 'finished' ? 'Full Time' : 'Pre-Match'}
              </span>
            )}
          </div>

          {/* Score section */}
          <div className="px-8 py-8">
            <div className="flex items-center justify-between gap-4">
              {/* Home */}
              <div className="flex-1 text-right">
                <div className="flex items-center gap-2 justify-end">
                  {getFlagUrl(match.home_team) && (
                    <img src={getFlagUrl(match.home_team)} alt={match.home_team} className="w-8 h-5 object-cover rounded-sm" />
                  )}
                  <p className="text-2xl font-bold tracking-tight leading-tight">{match.home_team}</p>
                </div>
                <p className="text-xs text-zinc-600 mt-1 uppercase tracking-widest">Home</p>
              </div>

              {/* Score */}
              <div className="text-center shrink-0">
                <div className="flex items-center gap-3">
                  <span className="text-6xl font-black tabular-nums" style={{
                    color: isLive ? '#F59E0B' : 'white',
                    textShadow: isLive ? '0 0 40px rgba(245,158,11,0.3)' : 'none'
                  }}>
                    {match.home_score ?? 0}
                  </span>
                  <span className="text-3xl font-light text-zinc-700">:</span>
                  <span className="text-6xl font-black tabular-nums" style={{
                    color: isLive ? '#F59E0B' : 'white',
                    textShadow: isLive ? '0 0 40px rgba(245,158,11,0.3)' : 'none'
                  }}>
                    {match.away_score ?? 0}
                  </span>
                </div>
                {isLive && match.minute && (
                  <p className="text-xs mt-2 font-bold" style={{ color: '#F59E0B' }}>
                    {match.minute}'
                  </p>
                )}
              </div>

              {/* Away */}
              <div className="flex-1 text-left">
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold tracking-tight leading-tight">{match.away_team}</p>
                  {getFlagUrl(match.away_team) && (
                    <img src={getFlagUrl(match.away_team)} alt={match.away_team} className="w-8 h-5 object-cover rounded-sm" />
                  )}
                </div>
                <p className="text-xs text-zinc-600 mt-1 uppercase tracking-widest">Away</p>
              </div>
            </div>

            {/* Odds strip */}
            {(match.current_odds_home || match.current_odds_draw || match.current_odds_away) && (
              <div className="mt-6 pt-6 flex justify-center gap-4" style={{ borderTop: '1px solid #1a1a1a' }}>
                {[
                  { label: '1', sublabel: match.home_team, value: match.current_odds_home },
                  { label: 'X', sublabel: 'Draw', value: match.current_odds_draw },
                  { label: '2', sublabel: match.away_team, value: match.current_odds_away },
                ].map((o) => o.value && (
                  <div key={o.label} className="text-center px-5 py-2 rounded-lg" style={{ background: '#0a0a0a', border: '1px solid #1f1f1f' }}>
                    <p className="text-xs text-zinc-600 mb-0.5">{o.label}</p>
                    <p className="text-base font-bold" style={{ color: '#F59E0B' }}>{o.value}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">{o.sublabel}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FINISHED */}
        {match.status === 'finished' && (
          <>
            <MatchReplay
              events={events}
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              homeScore={match.home_score ?? 0}
              awayScore={match.away_score ?? 0}
            />
            <CrowdVsMarket
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              fanHomePct={fanHomePct}
              fanDrawPct={fanDrawPct}
              fanAwayPct={fanAwayPct}
              oddsHome={match.current_odds_home}
              oddsDraw={match.current_odds_draw}
              oddsAway={match.current_odds_away}
              totalVotes={votes.total}
            />
            <PostMatchDebrief
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              homeScore={match.home_score ?? 0}
              awayScore={match.away_score ?? 0}
              events={events}
            />
            <PulsePredictions
              fixtureId={match.fixture_id}
              homeTeam={match.home_team}
              awayTeam={match.away_team}
            />
            <MatchFeed matchId={Number(params.id)} initialEvents={events} />
          </>
        )}

        {/* LIVE */}
        {match.status === 'inprogress' && (
          <>
            <MatchFeed matchId={Number(params.id)} initialEvents={events} />
            <CrowdVsMarket
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              fanHomePct={fanHomePct}
              fanDrawPct={fanDrawPct}
              fanAwayPct={fanAwayPct}
              oddsHome={match.current_odds_home}
              oddsDraw={match.current_odds_draw}
              oddsAway={match.current_odds_away}
              totalVotes={votes.total}
            />
            <PulsePredictions
              fixtureId={match.fixture_id}
              homeTeam={match.home_team}
              awayTeam={match.away_team}
            />
            <AIAnalysis homeTeam={match.home_team} awayTeam={match.away_team} status={match.status} />
          </>
        )}

        {/* PREMATCH */}
        {match.status === 'prematch' && (
          <>
            <AIAnalysis homeTeam={match.home_team} awayTeam={match.away_team} status={match.status} />
            <CrowdVsMarket
              homeTeam={match.home_team}
              awayTeam={match.away_team}
              fanHomePct={fanHomePct}
              fanDrawPct={fanDrawPct}
              fanAwayPct={fanAwayPct}
              oddsHome={match.current_odds_home}
              oddsDraw={match.current_odds_draw}
              oddsAway={match.current_odds_away}
              totalVotes={votes.total}
            />
            <PulsePredictions
              fixtureId={match.fixture_id}
              homeTeam={match.home_team}
              awayTeam={match.away_team}
            />
            <MatchFeed matchId={Number(params.id)} initialEvents={events} />
          </>
        )}
      </div>

      <AIChat />
    </main>
  )
}