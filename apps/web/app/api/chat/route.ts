import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { checkRateLimit, getClientIp } from '../../lib/rate-limit'

const TXLINE_BASE = 'https://txline.txodds.com'
const TXLINE_TOKEN = process.env.TXLINE_API_TOKEN

const sb = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://example.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'demo-anon-key'
)

type TxLineHeaders = Record<string, string>

async function fetchTxLineHeaders(): Promise<TxLineHeaders> {
  const authRes = await fetch(`${TXLINE_BASE}/auth/guest/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  const json = await authRes.json()
  console.log('✅ TxLINE JWT:', json.token ? 'received' : 'MISSING')
  console.log('✅ TXLINE_TOKEN:', TXLINE_TOKEN ? 'SET' : 'MISSING')
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${json.token}`,
    'X-Api-Token': TXLINE_TOKEN!,
  }
}

async function getFixtures(headers: TxLineHeaders) {
  const res = await fetch(`${TXLINE_BASE}/api/fixtures/snapshot`, { headers })
  console.log('📦 Fixtures status:', res.status)
  const data = await res.json()
  console.log('📦 Fixtures data:', Array.isArray(data) ? `${data.length} fixtures` : JSON.stringify(data).slice(0, 200))
  return data
}

async function getOdds(fixtureId: string, headers: TxLineHeaders) {
  const res = await fetch(`${TXLINE_BASE}/api/odds/snapshot/${fixtureId}`, { headers })
  return res.json()
}

async function getScores(fixtureId: string, headers: TxLineHeaders) {
  const res = await fetch(`${TXLINE_BASE}/api/scores/snapshot/${fixtureId}`, { headers })
  return res.json()
}

const TWO_HOURS = 120 * 60 * 1000

function classifyFixtures(fixtures: any[]) {
  const now = Date.now()
  const live = fixtures?.filter((f: any) => f.StartTime <= now && f.StartTime >= now - TWO_HOURS) || []
  const upcoming = fixtures?.filter((f: any) => f.StartTime > now) || []
  const finished = fixtures?.filter((f: any) => f.StartTime < now - TWO_HOURS) || []
  return { live, upcoming, finished }
}

function detectIntent(message: string) {
  const msg = message.toLowerCase()
  if (msg.includes('live') || msg.includes('score') || msg.includes('happening') || msg.includes('minute') || msg.includes('current') || msg.includes('standing') || msg.includes('now')) return 'live'
  if (msg.includes('when') || msg.includes('next') || msg.includes('schedule') || msg.includes('play') || msg.includes('upcoming')) return 'schedule'
  if (msg.includes('odds') || msg.includes('favor') || msg.includes('chance') || msg.includes('likely') || msg.includes('bet')) return 'odds'
  if (msg.includes('goal') || msg.includes('card') || msg.includes('event') || msg.includes('happen') || msg.includes('why') || msg.includes('red') || msg.includes('yellow')) return 'events'
  if (msg.includes('summary') || msg.includes('recap') || msg.includes('half') || msg.includes('summarize') || msg.includes('result')) return 'summary'
  return 'general'
}

function extractTeamName(message: string, fixtures: any[]): string | null {
  if (!fixtures?.length) return null
  const msg = message.toLowerCase()
  for (const f of fixtures) {
    const p1 = f.Participant1?.toLowerCase()
    const p2 = f.Participant2?.toLowerCase()
    if (p1 && msg.includes(p1)) return f.Participant1
    if (p2 && msg.includes(p2)) return f.Participant2
  }
  return null
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req)
  const limit = checkRateLimit(`chat:${ip}`, 15)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests — please slow down.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    )
  }

  const { message, history = [] } = await req.json()
  const intent = detectIntent(message)
  console.log('🎯 Intent detected:', intent, '| Message:', message)

  let dataContext = ''

  try {
    // Isang beses lang tatawag ng TxLine auth — ibabahagi na lang ito
    // sa lahat ng getFixtures/getOdds/getScores calls sa loob ng request na 'to.
    const txLineHeaders = await fetchTxLineHeaders()

    if (intent === 'live') {
      // Query Supabase first for actual live status
      const { data: liveMatches } = await sb
        .from('matches')
        .select('*')
        .eq('status', 'inprogress')

      console.log('🔴 Live matches from Supabase:', liveMatches?.length ?? 0)

      if (liveMatches && liveMatches.length > 0) {
        // Get TxLINE scores for each live match
        const scoresData = await Promise.all(
          liveMatches.slice(0, 3).map((m: any) => getScores(String(m.fixture_id), txLineHeaders))
        )
        dataContext = `Currently LIVE matches:
${liveMatches.map((m: any) => `• ${m.home_team} ${m.home_score ?? 0}-${m.away_score ?? 0} ${m.away_team} | Minute: ${m.minute ?? '?'}'`).join('\n')}

Detailed TxLINE scores data: ${JSON.stringify(scoresData).slice(0, 1000)}`
      } else {
        // No live matches — show upcoming
        const fixtures = await getFixtures(txLineHeaders)
        const { upcoming } = classifyFixtures(fixtures)
        const next = upcoming.sort((a: any, b: any) => a.StartTime - b.StartTime).slice(0, 3)
        dataContext = `No live matches right now. Next upcoming matches:
${next.map((f: any) => `• ${f.Participant1} vs ${f.Participant2} — ${new Date(f.StartTime).toUTCString()}`).join('\n')}`
      }

    } else if (intent === 'schedule') {
      const fixtures = await getFixtures(txLineHeaders)
      const { upcoming } = classifyFixtures(fixtures)
      const sorted = upcoming.sort((a: any, b: any) => a.StartTime - b.StartTime).slice(0, 5)

      // Also check Supabase for prematch matches
      const { data: prematchMatches } = await sb
        .from('matches')
        .select('*')
        .eq('status', 'prematch')
        .order('start_time', { ascending: true })
        .limit(5)

      console.log('📅 Upcoming from TxLINE:', sorted.length, '| From Supabase:', prematchMatches?.length ?? 0)

      dataContext = `Upcoming World Cup fixtures:
TxLINE data: ${sorted.map((f: any) => `• ${f.Participant1} vs ${f.Participant2} — ${new Date(f.StartTime).toUTCString()}`).join('\n')}
${prematchMatches && prematchMatches.length > 0 ? `\nSupabase confirmed upcoming:\n${prematchMatches.map((m: any) => `• ${m.home_team} vs ${m.away_team} — ${m.start_time}`).join('\n')}` : ''}`

    } else if (intent === 'odds') {
      const fixtures = await getFixtures(txLineHeaders)
      const teamName = extractTeamName(message, fixtures)
      let targetFixtures = fixtures?.slice(0, 3) || []

      if (teamName) {
        targetFixtures = fixtures?.filter((f: any) =>
          f.Participant1 === teamName || f.Participant2 === teamName
        ).slice(0, 2) || []
      }

      // Also check Supabase odds
      const { data: dbMatches } = await sb
        .from('matches')
        .select('home_team, away_team, current_odds_home, current_odds_draw, current_odds_away')
        .not('current_odds_home', 'is', null)
        .limit(5)

      const oddsData = await Promise.all(
        targetFixtures.map((f: any) => getOdds(String(f.FixtureId), txLineHeaders))
      )

      dataContext = `Odds data:
TxLINE odds: ${JSON.stringify(oddsData).slice(0, 800)}
${dbMatches && dbMatches.length > 0 ? `\nCurrent odds from our database:\n${dbMatches.map((m: any) => `• ${m.home_team} vs ${m.away_team}: Home ${m.current_odds_home} | Draw ${m.current_odds_draw} | Away ${m.current_odds_away}`).join('\n')}` : ''}`

    } else if (intent === 'events' || intent === 'summary') {
      const fixtures = await getFixtures(txLineHeaders)
      const teamName = extractTeamName(message, fixtures)

      // Check Supabase for recent events
      let eventsQuery = sb
        .from('match_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10)

      if (teamName) {
        const { data: teamMatch } = await sb
          .from('matches')
          .select('fixture_id')
          .or(`home_team.eq.${teamName},away_team.eq.${teamName}`)
          .single()

        if (teamMatch) {
          eventsQuery = sb
            .from('match_events')
            .select('*')
            .eq('fixture_id', teamMatch.fixture_id)
            .order('created_at', { ascending: false })
            .limit(10)
        }
      }

      const { data: recentEvents } = await eventsQuery
      const scores = teamName ? await getScores(String(fixtures?.find((f: any) =>
        f.Participant1 === teamName || f.Participant2 === teamName
      )?.FixtureId ?? ''), txLineHeaders) : null

      dataContext = `Recent match events:
${recentEvents?.map((e: any) => `• ${e.event_type.toUpperCase()} — ${e.description} ${e.ai_commentary ? `(AI: ${e.ai_commentary})` : ''}`).join('\n') ?? 'No recent events'}
${scores ? `\nTxLINE scores data: ${JSON.stringify(scores).slice(0, 500)}` : ''}`

    } else {
      // General overview
      const { data: liveMatches } = await sb.from('matches').select('*').eq('status', 'inprogress')
      const { data: upcomingMatches } = await sb.from('matches').select('*').eq('status', 'prematch').order('start_time', { ascending: true }).limit(3)
      const { data: finishedMatches } = await sb.from('matches').select('*').eq('status', 'finished').limit(3)

      console.log(`📊 Overview — Live: ${liveMatches?.length ?? 0}, Upcoming: ${upcomingMatches?.length ?? 0}, Finished: ${finishedMatches?.length ?? 0}`)

      dataContext = `World Cup 2026 overview:
- Live now: ${liveMatches?.length ?? 0} matches ${liveMatches && liveMatches.length > 0 ? `(${liveMatches.map((m: any) => `${m.home_team} vs ${m.away_team}`).join(', ')})` : ''}
- Upcoming: ${upcomingMatches?.length ?? 0} fixtures ${upcomingMatches && upcomingMatches.length > 0 ? `\n  Next: ${upcomingMatches.map((m: any) => `${m.home_team} vs ${m.away_team} (${m.start_time})`).join('\n  ')}` : ''}
- Finished: ${finishedMatches?.length ?? 0} matches ${finishedMatches && finishedMatches.length > 0 ? `(${finishedMatches.map((m: any) => `${m.home_team} ${m.home_score}-${m.away_score} ${m.away_team}`).join(', ')})` : ''}`
    }

  } catch (err) {
    console.error('❌ Data error:', err)
    dataContext = 'Live data temporarily unavailable.'
  }

  const systemPrompt = `You are TAKTIKA AI, an elite autonomous World Cup 2026 intelligence agent powered by TxLINE live data and Supabase real-time database.

Rules:
- Be sharp, pundit-like, and confident. Max 3-4 sentences per answer.
- ALWAYS use the provided data. Never guess scores or odds.
- Format times in a fan-friendly way (e.g. "kicks off at 3PM UTC").
- When discussing odds, explain what they mean for the fan.
- When discussing live matches, mention the current score and minute.
- Never say "I cannot access" — you have live data, use it.
- You are an autonomous agent — be proactive and insightful.

Current Live Data:
${dataContext}`

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: systemPrompt },
          ...history.slice(-6),
          { role: 'user', content: message },
        ],
        temperature: 0.7,
        max_tokens: 300,
      }),
    })

    const data = await res.json()

    if (!data.choices?.[0]?.message?.content) {
      console.error('❌ Groq bad response:', JSON.stringify(data))
      return NextResponse.json({ error: 'Failed to respond' }, { status: 500 })
    }

    const reply = data.choices[0].message.content
    console.log('🤖 Groq response:', reply.slice(0, 100))
    return NextResponse.json({ reply })
  } catch (err) {
    console.error('❌ Groq error:', err)
    return NextResponse.json({ error: 'Failed to respond' }, { status: 500 })
  }
}