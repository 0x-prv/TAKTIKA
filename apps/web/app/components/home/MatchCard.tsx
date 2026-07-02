'use client'

import Link from 'next/link'
import { Match } from '../../lib/supabase'
import { clsx } from 'clsx'
import { getFlagUrl } from '../../lib/flags'
import CountdownTimer from '../CountdownTimer'


function getOddsPrediction(match: Match): { label: string; confidence: string } | null {
  const h = match.current_odds_home
  const d = match.current_odds_draw
  const a = match.current_odds_away
  if (!h || !d || !a) return null
  const min = Math.min(h, d, a)
  if (min === h) return { label: `${match.home_team} favored`, confidence: h < 1.8 ? 'High' : h < 2.5 ? 'Med' : 'Low' }
  if (min === a) return { label: `${match.away_team} favored`, confidence: a < 1.8 ? 'High' : a < 2.5 ? 'Med' : 'Low' }
  return { label: 'Draw likely', confidence: 'Low' }
}

export default function MatchCard({ match }: { match: Match }) {
  const isLive = match.status === 'inprogress'
  const isFinished = match.status === 'finished'
  const isPrematch = !isLive && !isFinished
  const prediction = getOddsPrediction(match)

  const homeWon = isFinished && (match.home_score ?? 0) > (match.away_score ?? 0)
  const awayWon = isFinished && (match.away_score ?? 0) > (match.home_score ?? 0)
  const isDraw = isFinished && match.home_score === match.away_score

  return (
    <Link href={`/match/${match.fixture_id}`}>
      <div className={clsx(
        'rounded-3xl px-7 py-6 transition-all cursor-pointer relative overflow-hidden',
        isLive
          ? 'border border-amber-500/40 hover:border-amber-400/70 hover:-translate-y-1 hover:shadow-[0_0_40px_rgba(245,158,11,0.18)] duration-300'
          : 'border border-white/10 hover:border-amber-400/40 hover:bg-white/[0.05] hover:-translate-y-1 hover:shadow-[0_0_40px_rgba(245,158,11,0.12)] duration-300'
      )} style={{
        background: isLive
          ? 'linear-gradient(135deg, rgba(245,158,11,0.1) 0%, rgba(10,15,30,0.95) 60%)'
          : 'rgba(255,255,255,0.03)'
      }}>

        {isLive && (
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at top left, rgba(245,158,11,0.08) 0%, transparent 60%)' }} />
        )}

        <div className="flex items-center justify-between relative gap-4">
          {/* Home */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {getFlagUrl(match.home_team) && (
              <img src={getFlagUrl(match.home_team)} alt={match.home_team}
                className="w-9 h-6 object-cover rounded shrink-0" />
            )}
            <p className={clsx('font-extrabold text-base truncate', homeWon ? 'text-white' : isFinished ? 'text-white/50' : 'text-white')}>
              {match.home_team}
            </p>
          </div>

          {/* Center */}
          <div className="text-center shrink-0 min-w-[110px]">
            {isLive && (
              <div className="flex items-center justify-center gap-1 mb-1">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-400"></span>
                </span>
                <span className="text-xs font-bold uppercase tracking-widest" style={{ color: '#F59E0B' }}>
                  {match.minute ? `LIVE • ${match.minute}'` : 'LIVE'}
                </span>
              </div>
            )}
            {isLive || isFinished ? (
              <p className="text-3xl font-black tabular-nums" style={{ color: isLive ? '#F59E0B' : 'white' }}>
                {match.home_score ?? 0}
                <span className="mx-1.5 font-light" style={{ color: 'rgba(255,255,255,0.2)' }}>:</span>
                {match.away_score ?? 0}
              </p>
            ) : (
              <div>
                <p className="text-sm font-bold" style={{ color: 'rgba(255,255,255,0.5)' }}>
                  {match.start_time
                    ? new Date(match.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' })
                    : 'TBD'}
                </p>
                <p className="text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
                  {match.start_time
                    ? new Date(match.start_time).toLocaleDateString('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' })
                    : ''}
                </p>
              </div>
            )}
          </div>

          {/* Away */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0 justify-end">
            <p className={clsx('font-extrabold text-base truncate', awayWon ? 'text-white' : isFinished ? 'text-white/50' : 'text-white')}>
              {match.away_team}
            </p>
            {getFlagUrl(match.away_team) && (
              <img src={getFlagUrl(match.away_team)} alt={match.away_team}
                className="w-7 h-5 object-cover rounded shrink-0" />
            )}
          </div>
        </div>

        {/* Bottom strip */}
        <div className="flex items-center justify-between mt-3 pt-3 relative"
          style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>

          {/* Left info */}
          <div className="flex items-center gap-2">
            {isPrematch && match.start_time && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>Starts in</span>
                <CountdownTimer startTime={match.start_time} />
              </div>
            )}
            {isFinished && (
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                {homeWon ? `${match.home_team} win` : awayWon ? `${match.away_team} win` : 'Draw'}
              </span>
            )}
            {isLive && prediction && (
              <span className="text-xs" style={{ color: 'rgba(255,255,255,0.3)' }}>
                🤖 AI • {prediction.label}
              </span>
            )}
          </div>

          {/* Right — AI prediction or status */}
          <div className="flex items-center gap-2">
            {isPrematch && prediction && (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.15)' }}>
                <span className="text-xs" style={{ color: '#F59E0B' }}>⚡</span>
                <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>{prediction.label}</span>
              </div>
            )}
            {isFinished && (
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.3)' }}>
                FT
              </span>
            )}
            <div className="flex items-center gap-2 text-amber-400 group">
  <span className="text-xs font-semibold uppercase tracking-widest">
    Open
  </span>
  <span className="transition-transform duration-300 group-hover:translate-x-1">
    →
  </span>
</div>
          </div>
        </div>
      </div>
    </Link>
  )
}