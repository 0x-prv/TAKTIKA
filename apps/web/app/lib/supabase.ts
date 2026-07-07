import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://example.supabase.co',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'demo-anon-key'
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

export type AgentEvent = {
  id: string
  fixture_id: number | null
  action_type:
    | 'stream_connected'
    | 'stream_reconnecting'
    | 'stream_error'
    | 'fixtures_sync_start'
    | 'fixtures_sync_complete'
    | 'status_cleanup'
    | 'match_archived'
    | 'score_event'
    | 'goal_detected'
    | 'card_detected'
    | 'odds_shift'
    | 'insight_generation_start'
    | 'insight_generation_complete'
    | 'insight_debounced'
    | 'commentary_generated'
  title: string
  detail: string | null
  status: 'info' | 'success' | 'warning' | 'error'
  created_at: string
}