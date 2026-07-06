import { NextRequest, NextResponse } from 'next/server'
import { checkRateLimit, getClientIp } from '../../lib/rate-limit'

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const limit = checkRateLimit(`analysis:${ip}`, 10)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests — please slow down.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      )
    }

    const { homeTeam, awayTeam } = await req.json()

    const prompt = `You are TAKTIKA, an elite AI football tactician. Give a sharp, pundit-style pre-match analysis for ${homeTeam} vs ${awayTeam} in the 2026 FIFA World Cup.

Format your response as JSON with exactly these fields:
{
  "verdict": "One bold sentence prediction (max 20 words)",
  "home_strengths": "2 sentences about ${homeTeam}'s key strengths and tactics",
  "away_strengths": "2 sentences about ${awayTeam}'s key strengths and tactics",
  "key_battle": "1 sentence about the key tactical matchup to watch",
  "prediction": "${homeTeam} Win | Draw | ${awayTeam} Win",
  "confidence": "High | Medium | Low"
}

Be direct, analytical, and confident. No fluff.`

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
        max_tokens: 500,
      }),
    })

    const data = await res.json()

    if (!res.ok) {
      console.error('❌ Groq API error (analysis):', res.status, data)
      return NextResponse.json({ error: 'Failed to generate analysis' }, { status: 502 })
    }

    const content = data.choices?.[0]?.message?.content
    if (!content) {
      console.error('❌ Groq response missing content (analysis):', data)
      return NextResponse.json({ error: 'Failed to generate analysis' }, { status: 502 })
    }

    // Strip markdown if present
    const clean = content.replace(/```json|```/g, '').trim()
    const analysis = JSON.parse(clean)

    return NextResponse.json({ analysis })
  } catch (err) {
    console.error('❌ analysis route error:', err)
    return NextResponse.json({ error: 'Failed to generate analysis' }, { status: 500 })
  }
}