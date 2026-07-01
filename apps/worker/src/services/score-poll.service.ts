import { supabase } from "../lib/supabase";
import { TXLINE_BASE_URL, API_TOKEN, getJWT } from "../lib/txline-client";

export async function pollScores() {
  console.log('🔄 Auto-syncing scores...')
  const { data: matches } = await supabase
    .from('matches')
    .select('fixture_id, home_team, away_team, status')
    .in('status', ['inprogress', 'prematch'])

  if (!matches) return

  const jwt = await getJWT()

  for (const match of matches) {
    try {
      const res = await fetch(
        `${TXLINE_BASE_URL}/api/scores/snapshot/${match.fixture_id}`,
        {
          headers: {
            Authorization: `Bearer ${jwt}`,
            'X-Api-Token': API_TOKEN,
            'Content-Type': 'application/json',
          }
        }
      )
      if (!res.ok) continue

      const events = await res.json() as any[]
      if (!Array.isArray(events) || events.length === 0) continue

      const finalised = events.find((e: any) => e.Action === 'game_finalised')
      const withScore = events.filter((e: any) => e.Score?.Participant1?.Total?.Goals != null).pop()
      const liveEvent = events.find((e: any) => e.StatusId === 2 || e.Clock?.Running === true)

      const homeScore = withScore?.Score?.Participant1?.Total?.Goals ?? 0
      const awayScore = withScore?.Score?.Participant2?.Total?.Goals ?? 0
      const isFinished = !!finalised
      const isLive = !isFinished && !!liveEvent
      const status = isFinished ? 'finished' : isLive ? 'inprogress' : match.status

      await supabase.from('matches').update({
        home_score: homeScore,
        away_score: awayScore,
        status,
        updated_at: new Date().toISOString(),
      }).eq('fixture_id', match.fixture_id)

    } catch (err) {
      // silent fail
    }
  }
  console.log('✅ Auto-sync scores done')
}