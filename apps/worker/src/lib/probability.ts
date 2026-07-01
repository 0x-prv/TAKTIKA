export interface WinProbability {
  homeWin: number;
  draw: number;
  awayWin: number;
}

export function calculateWinProbability(
  oddsHome: number | null,
  oddsDraw: number | null,
  oddsAway: number | null
): WinProbability {
  if (!oddsHome || !oddsDraw || !oddsAway || oddsHome <= 0 || oddsDraw <= 0 || oddsAway <= 0) {
    return { homeWin: 33, draw: 34, awayWin: 33 };
  }

  const impliedHome = 1 / oddsHome;
  const impliedDraw = 1 / oddsDraw;
  const impliedAway = 1 / oddsAway;
  const total = impliedHome + impliedDraw + impliedAway;

  return {
    homeWin: Math.round((impliedHome / total) * 100),
    draw: Math.round((impliedDraw / total) * 100),
    awayWin: Math.round((impliedAway / total) * 100),
  };
}