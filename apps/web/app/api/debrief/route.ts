import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { homeTeam, awayTeam, homeScore, awayScore, events } = await req.json()

  const eventSummary = events.length > 0
    ? events.map((e: any) => `- ${e.event_type}: ${e.description}`).join('\n')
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

  try {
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
    const content = data.choices[0].message.content
    const clean = content.replace(/```json|```/g, '').trim()
    const debrief = JSON.parse(clean)

    return NextResponse.json({ debrief })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to generate debrief' }, { status: 500 })
  }
}