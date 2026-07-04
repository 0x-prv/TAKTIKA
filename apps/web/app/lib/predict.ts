import { supabase, Match } from './supabase'

export type Prediction = {
  homePercent: number
  drawPercent: number
  awayPercent: number
  confidence: 'HIGH' | 'MEDIUM' | 'LOW'
  insight: string
}

// Fallback lang ito kapag wala pang match_insights row (bagong match, hindi pa na-process ng worker)
// Pure math, walang Groq call — ligtas gamitin sa homepage kahit anong oras.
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

export async function getMatchPrediction(match: Match): Promise<Prediction | null> {
  // 1. UNANG PAGPIPILIAN — basahin sa match_insights (ginawa na ng worker, single source of truth)
  const { data: insight, error } = await supabase
    .from('match_insights')
    .select('home_win, draw, away_win, story')
    .eq('fixture_id', match.fixture_id)
    .maybeSingle()

  if (error) {
    console.error('match_insights fetch error:', error)
  }

  if (
    insight &&
    insight.home_win != null &&
    insight.draw != null &&
    insight.away_win != null
  ) {
    const topPercent = Math.max(insight.home_win, insight.draw, insight.away_win)

    return {
      homePercent: insight.home_win,
      drawPercent: insight.draw,
      awayPercent: insight.away_win,
      confidence: getConfidence(topPercent),
      insight:
        insight.story ||
        `${match.home_team} vs ${match.away_team} — a fixture worth watching.`,
    }
  }

  // 2. FALLBACK — wala pang match_insights row (bagong match), gamitin na lang ang raw odds
  const h = match.current_odds_home
  const d = match.current_odds_draw
  const a = match.current_odds_away

  // No odds yet — can't compute percentages, skip prediction panel entirely
  if (!h || !d || !a) return null

  const probs = calculateImpliedProbabilities(h, d, a)
  const topPercent = Math.max(probs.home, probs.draw, probs.away)

  return {
    homePercent: probs.home,
    drawPercent: probs.draw,
    awayPercent: probs.away,
    confidence: getConfidence(topPercent),
    insight: `${match.home_team} and ${match.away_team} face off with the market split close to even.`,
  }
}