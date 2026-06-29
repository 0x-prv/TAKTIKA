'use client'

import Link from 'next/link'
import { Match } from '../lib/supabase'
import { clsx } from 'clsx'
import { getFlagUrl } from '../lib/flags'
import CountdownTimer from './CountdownTimer'

function formatKickoff(startTime: string | null): string {
  if (!startTime) return 'TBD'
  const date = new Date(startTime)
  return date.toLocaleDateString('en-GB', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }) + ' · ' + date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC'
  })
}

function getOddsPrediction(match: Match): string | null {
  const h = match.current_odds_home
  const d = match.current_odds_draw
  const a = match.current_odds_away

  if (!h || !d || !a) return null

  const min = Math.min(h, d, a)
  if (min === h) return `${match.home_team} favored · ${h}`
  if (min === a) return `${match.away_team} favored · ${a}`
  return `Draw likely · ${d}`
}

export default function MatchCard({ match }: { match: Match }) {
  const isLive = match.status === 'inprogress'
  const isFinished = match.status === 'finished'
  const isPrematch = !isLive && !isFinished
  const prediction = getOddsPrediction(match)

  return (
    <Link href={`/match/${match.fixture_id}`}>
      <div className={clsx(
        'rounded-xl px-6 py-5 transition-all cursor-pointer group relative overflow-hidden',
        isLive
          ? 'border border-amber-500/30 hover:border-amber-500/50'
          : 'border border-white/5 hover:border-white/10'
      )} style={{
        background: isLive
          ? 'linear-gradient(135deg, rgba(245,158,11,0.08) 0%, rgba(255,255,255,0.02) 100%)'
          : 'rgba(255,255,255,0.03)'
      }}>

        {isLive && (
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top left, rgba(245,158,11,0.06) 0%, transparent 70%)' }} />
        )}

        <div className="flex items-center justify-between relative">
          {/* Home team */}
          <div className="flex items-center gap-2 flex-1">
            {getFlagUrl(match.home_team) && (
              <img src={getFlagUrl(match.home_team)} alt={match.home_team} className="w-6 h-4 object-cover rounded-sm" />
            )}
            <p className="font-bold text-sm text-white">{match.home_team}</p>
          </div>

          {/* Score or time */}
          <div className="text-center px-4 min-w-[100px]">
            {isLive || isFinished ? (
              <div>
                <p className="text-2xl font-black tabular-nums" style={{ color: isLive ? '#F59E0B' : 'white' }}>
                  {match.home_score ?? 0}
                  <span className="mx-2" style={{ color: 'rgba(255,255,255,0.15)' }}>:</span>
                  {match.away_score ?? 0}
                </p>
                {isLive && match.minute && (
                  <p className="text-xs mt-1" style={{ color: '#F59E0B99' }}>{match.minute}'</p>
                )}
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-white/60">{formatKickoff(match.start_time)}</p>
                <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.2)' }}>UTC</p>
              </div>
            )}
          </div>

          {/* Away team */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            <p className="font-bold text-sm text-white">{match.away_team}</p>
            {getFlagUrl(match.away_team) && (
              <img src={getFlagUrl(match.away_team)} alt={match.away_team} className="w-6 h-4 object-cover rounded-sm" />
            )}
          </div>
        </div>

        {/* Bottom strip */}
        <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          
          {/* AI Prediction */}
          {prediction && isPrematch && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs" style={{ color: '#F59E0B' }}>⚡</span>
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.4)' }}>
                {prediction}
              </span>
            </div>
          )}

          {/* Finished — show final result */}
          {isFinished && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                {(match.home_score ?? 0) > (match.away_score ?? 0)
                  ? `${match.home_team} won`
                  : (match.away_score ?? 0) > (match.home_score ?? 0)
                  ? `${match.away_team} won`
                  : 'Draw'}
              </span>
            </div>
          )}

          {/* Live — show live indicator */}
          {isLive && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>
                Live updates
              </span>
            </div>
          )}

          {/* Status */}
          <div className="ml-auto">
            {isLive && (
              <span className="flex items-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-400"></span>
                </span>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Live</span>
              </span>
            )}
            {isFinished && <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.3)' }}>Full Time</span>}
            {isPrematch && match.start_time && (
  <CountdownTimer startTime={match.start_time} />
)}
          </div>
        </div>
      </div>
    </Link>
  )
}