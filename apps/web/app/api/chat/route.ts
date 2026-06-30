import { NextRequest, NextResponse } from 'next/server'

const TXLINE_BASE = 'https://txline.txodds.com'
const TXLINE_TOKEN = process.env.TXLINE_API_TOKEN

async function getTxLineHeaders() {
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

async function getFixtures() {
  const headers = await getTxLineHeaders()
  const res = await fetch(`${TXLINE_BASE}/api/fixtures/snapshot`, { headers })
  console.log('📦 Fixtures status:', res.status)
  const data = await res.json()
  console.log('📦 Fixtures data:', Array.isArray(data) ? `${data.length} fixtures` : JSON.stringify(data).slice(0, 200))
  return data
}

async function getOdds(fixtureId: string) {
  const headers = await getTxLineHeaders()
  const res = await fetch(`${TXLINE_BASE}/api/odds/snapshot/${fixtureId}`, { headers })
  console.log('📦 Odds status:', res.status)
  return res.json()
}

async function getScores(fixtureId: string) {
  const headers = await getTxLineHeaders()
  const res = await fetch(`${TXLINE_BASE}/api/scores/snapshot/${fixtureId}`, { headers })
  console.log('📦 Scores status:', res.status)
  return res.json()
}

async function getLiveScores(fixtureId: string) {
  const headers = await getTxLineHeaders()
  const res = await fetch(`${TXLINE_BASE}/api/scores/updates/${fixtureId}`, { headers })
  console.log('📦 Live scores status:', res.status)
  return res.json()
}

function detectIntent(message: string) {
  const msg = message.toLowerCase()
  if (msg.includes('live') || msg.includes('score') || msg.includes('happening') || msg.includes('minute')) return 'live'
  if (msg.includes('when') || msg.includes('next') || msg.includes('schedule') || msg.includes('play')) return 'schedule'
  if (msg.includes('odds') || msg.includes('favor') || msg.includes('chance') || msg.includes('likely')) return 'odds'
  if (msg.includes('goal') || msg.includes('card') || msg.includes('event') || msg.includes('happen') || msg.includes('why')) return 'events'
  if (msg.includes('summary') || msg.includes('recap') || msg.includes('half') || msg.includes('summarize')) return 'summary'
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

const TWO_HOURS = 120 * 60 * 1000

function classifyFixtures(fixtures: any[]) {
  const now = Date.now()
  const live = fixtures?.filter((f: any) => f.StartTime <= now && f.StartTime >= now - TWO_HOURS) || []
  const upcoming = fixtures?.filter((f: any) => f.StartTime > now) || []
  const finished = fixtures?.filter((f: any) => f.StartTime < now - TWO_HOURS) || []
  return { live, upcoming, finished }
}

export async function POST(req: NextRequest) {
  const { message, history = [] } = await req.json()
  const intent = detectIntent(message)
  console.log('🎯 Intent detected:', intent, '| Message:', message)

  let dataContext = ''

  try {
    if (intent === 'live') {
      const fixtures = await getFixtures()
      const { live } = classifyFixtures(fixtures)
      console.log('🔴 Live matches:', live.length)
      if (live.length > 0) {
        const scoresData = await Promise.all(
          live.slice(0, 3).map((f: any) => getLiveScores(String(f.FixtureId)))
        )
        dataContext = `Live matches from TxLINE:\n${JSON.stringify(live.slice(0, 3))}\n\nLive scores:\n${JSON.stringify(scoresData)}`
      } else {
        dataContext = `No live matches right now. TxLINE shows ${fixtures?.length || 0} total fixtures.`
      }
    } else if (intent === 'schedule') {
      const fixtures = await getFixtures()
      const { upcoming } = classifyFixtures(fixtures)
      const sorted = upcoming.sort((a: any, b: any) => a.StartTime - b.StartTime).slice(0, 5)
      console.log('📅 Upcoming matches:', sorted.length)
      dataContext = `Upcoming World Cup fixtures from TxLINE (StartTime is in epoch milliseconds):\n${JSON.stringify(sorted)}`
    } else if (intent === 'odds') {
      const fixtures = await getFixtures()
      const teamName = extractTeamName(message, fixtures)
      let targetFixtures = fixtures?.slice(0, 3) || []
      if (teamName) {
        targetFixtures = fixtures?.filter((f: any) =>
          f.Participant1 === teamName || f.Participant2 === teamName
        ).slice(0, 2) || []
      }
      const oddsData = await Promise.all(
        targetFixtures.map((f: any) => getOdds(String(f.FixtureId)))
      )
      dataContext = `Fixtures: ${JSON.stringify(targetFixtures)}\nOdds from TxLINE:\n${JSON.stringify(oddsData)}`
    } else if (intent === 'events' || intent === 'summary') {
      const fixtures = await getFixtures()
      const teamName = extractTeamName(message, fixtures)
      let targetFixture = fixtures?.[0]
      if (teamName) {
        targetFixture = fixtures?.find((f: any) =>
          f.Participant1 === teamName || f.Participant2 === teamName
        )
      }
      if (targetFixture) {
        const scores = await getScores(String(targetFixture.FixtureId))
        dataContext = `Match: ${targetFixture.Participant1} vs ${targetFixture.Participant2}\nEvents from TxLINE:\n${JSON.stringify(scores)}`
      }
    } else {
      const fixtures = await getFixtures()
      const { live, upcoming, finished } = classifyFixtures(fixtures)
      const nextFew = upcoming.sort((a: any, b: any) => a.StartTime - b.StartTime).slice(0, 3)
      console.log(`📊 Overview — Live: ${live.length}, Upcoming: ${upcoming.length}, Finished: ${finished.length}`)
      dataContext = `World Cup 2026 overview from TxLINE:
- Live now: ${live.length} matches
- Upcoming: ${upcoming.length} fixtures  
- Finished: ${finished.length} matches
Next matches (StartTime in epoch milliseconds): ${JSON.stringify(nextFew)}`
    }
  } catch (err) {
    console.error('❌ TxLINE error:', err)
    dataContext = 'TxLINE data temporarily unavailable.'
  }

  const systemPrompt = `You are TAKTIKA AI, an elite World Cup 2026 football intelligence assistant powered by TxLINE live data.

Rules:
- Be sharp, pundit-like, and confident. Max 3-4 sentences per answer.
- ALWAYS use TxLINE data when available. Never guess scores or odds.
- StartTime values are in epoch milliseconds — convert them to readable dates/times yourself before answering (e.g. "kicks off at 3PM UTC on July 5").
- If no live data, say what you DO know from TxLINE (schedule, upcoming matches).
- When discussing odds, explain what they mean (e.g. "Brazil are heavy favorites at 1.72").
- Never say "I cannot access" — instead say what TxLINE data shows.

Current TxLINE Data:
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