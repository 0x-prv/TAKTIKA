import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '../../lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const limit = checkRateLimit(`debrief:${ip}`, 10)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests — please slow down.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const body = await req.json()
    const { homeTeam, awayTeam, homeScore, awayScore, events } = body

    // Safe default kung walang events field o hindi array — hindi na mag-crash
    const safeEvents = Array.isArray(events) ? events : []

    const eventSummary = safeEvents.length > 0
      ? safeEvents.map((e: any) => `- ${e.event_type}: ${e.description}`).join('\n')
      : 'No recorded events.'

    const prompt = `You are TAKTIKA, an elite AI football analyst. Write a sharp post-match debrief for this World Cup 2026 match.

Match: ${homeTeam} ${homeScore} - ${awayScore} ${awayTeam}

Key Events:
${eventSummary}

Format as JSON:
{
  "headline": "One punchy headline (max 12 words)",
  "summary": "3 sentences summarizing the match narrative",
  "man_of_match": "Player name and one sentence why",
  "tactical_verdict": "2 sentences on what tactically decided the match",
  "rating_home": "Match rating for ${homeTeam} out of 10 (number only)",
  "rating_away": "Match rating for ${awayTeam} out of 10 (number only)"
}

Be bold, analytical, concise.`

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 600,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('❌ Groq API error (debrief):', res.status, data)
      return NextResponse.json({ error: 'Failed to generate debrief' }, { status: 502 })
    }

    const content = data.choices?.[0]?.message?.content
    if (!content) {
      console.error('❌ Groq response missing content (debrief):', data)
      return NextResponse.json({ error: 'Failed to generate debrief' }, { status: 502 })
    }

    const clean = content.replace(/```json|```/g, '').trim()
    const debrief = JSON.parse(clean)

    return NextResponse.json({ debrief })
  } catch (err) {
    console.error('❌ debrief route error:', err)
    return NextResponse.json({ error: 'Failed to generate debrief' }, { status: 500 })
  }
}