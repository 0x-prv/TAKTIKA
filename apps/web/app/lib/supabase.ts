import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

export type Match = {
  fixture_id: number
  home_team: string
  away_team: string
  home_score: number | null
  away_score: number | null
  status: string
  minute: number | null
  current_odds_home: number | null
  current_odds_draw: number | null
  current_odds_away: number | null
  start_time: string | null
  updated_at: string
}

export type MatchEvent = {
  id: string
  fixture_id: number
  event_type:
    | 'goal'
    | 'card'
    | 'odds_shift'
    | 'kickoff'
    | 'halftime'
    | 'fulltime'
    | 'state_change'
  description: string
  ai_commentary: string | null
  created_at: string
}