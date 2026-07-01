import { Match } from './supabase'

export type Prediction = {
  homePercent: number
  drawPercent: number
  awayPercent: number
  confidence: 'HIGH' | 'MEDIUM' | 'LOW'
  insight: string
}

// Convert decimal odds to implied win probabilities (normalized to 100%)
function calculateImpliedProbabilities(
  oddsHome: number,
  oddsDraw: number,
  oddsAway: number
): { home: number; draw: number; away: number } {
  const rawHome = 1 / oddsHome
  const rawDraw = 1 / oddsDraw
  const rawAway = 1 / oddsAway
  const total = rawHome + rawDraw + rawAway

  return {
    home: Math.round((rawHome / total) * 100),
    draw: Math.round((rawDraw / total) * 100),
    away: Math.round((rawAway / total) * 100),
  }
}

function getConfidence(topPercent: number): 'HIGH' | 'MEDIUM' | 'LOW' {
  if (topPercent >= 55) return 'HIGH'
  if (topPercent >= 40) return 'MEDIUM'
  return 'LOW'
}

async function generateInsightText(match: Match, probs: { home: number; draw: number; away: number }): Promise<string> {
  const GROQ_API_KEY = process.env.GROQ_API_KEY

  if (!GROQ_API_KEY) {
    return `${match.home_team} and ${match.away_team} face off with the market split close to even.`
  }

  try {
    const isLive = match.status === 'inprogress'
    const isFinished = match.status === 'finished'

    const context = isFinished
      ? `Final result: ${match.home_team} ${match.home_score}-${match.away_score} ${match.away_team}.`
      : isLive
      ? `Currently live: ${match.home_team} ${match.home_score}-${match.away_score} ${match.away_team}${match.minute ? ` at ${match.minute}'` : ''}.`
      : `Kickoff odds: ${match.home_team} ${probs.home}% / Draw ${probs.draw}% / ${match.away_team} ${probs.away}%.`

    const prompt = `Match: ${match.home_team} vs ${match.away_team}
${context}

Give a sharp 1-2 sentence pundit take on this matchup for a World Cup fan app. Be concise and insightful, no fluff.`

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          {
            role: 'system',
            content: 'You are TAKTIKA, a sharp football pundit. Be concise, insightful, max 2 sentences. Speak like a pundit, not a robot.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 100,
      }),
    })

    const data = (await response.json()) as any
    return data.choices?.[0]?.message?.content ?? `${match.home_team} vs ${match.away_team} — a fixture worth watching.`
  } catch (err) {
    console.error('Groq insight error:', err)
    return `${match.home_team} vs ${match.away_team} — a fixture worth watching.`
  }
}

export async function getMatchPrediction(match: Match): Promise<Prediction | null> {
  const h = match.current_odds_home
  const d = match.current_odds_draw
  const a = match.current_odds_away

  // No odds yet — can't compute percentages, skip prediction panel entirely
  if (!h || !d || !a) return null

  const probs = calculateImpliedProbabilities(h, d, a)
  const topPercent = Math.max(probs.home, probs.draw, probs.away)
  const confidence = getConfidence(topPercent)
  const insight = await generateInsightText(match, probs)

  return {
    homePercent: probs.home,
    drawPercent: probs.draw,
    awayPercent: probs.away,
    confidence,
    insight,
  }
}