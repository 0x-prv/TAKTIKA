export type MatchStatus = "prematch" | "inprogress" | "finished";
export type SignalType = "sharp_odds_movement" | "consensus_shift" | "steam_no_score" | "post_event_move" | "market_reversal" | "high_confidence_anomaly";
export type SignalDecision = "WATCH" | "ALERT" | "FADE" | "FOLLOW";
export type SignalSeverity = "low" | "medium" | "high" | "critical";
export type Direction = "home_shortening" | "draw_shortening" | "away_shortening" | "home_drifting" | "draw_drifting" | "away_drifting";

export interface SharpLineMatch {
  fixture_id: number;
  home_team: string;
  away_team: string;
  status: MatchStatus;
  minute: number | null;
  home_score: number;
  away_score: number;
  start_time: string | null;
  updated_at: string;
}

export interface OddsSnapshot {
  id?: string;
  fixture_id: number;
  market: string;
  home_odds: number;
  draw_odds: number;
  away_odds: number;
  source_timestamp: string;
  created_at?: string;
}

export interface ScoreContext {
  fixture_id: number;
  minute: number | null;
  home_score: number;
  away_score: number;
  event_type: "goal" | "yellow_card" | "red_card" | "score_update" | "fulltime";
  created_at: string;
}

export interface MarketSignal {
  id?: string;
  fixture_id: number;
  signal_type: SignalType;
  decision: SignalDecision;
  match_name: string;
  market: string;
  previous_odds: number;
  current_odds: number;
  percent_change: number;
  direction: Direction;
  severity: SignalSeverity;
  confidence: number;
  reason_code: string;
  explanation: string;
  rule_triggered: string;
  created_at: string;
}

export interface AccuracyMetrics {
  totalSignals: number;
  resolvedSignals: number;
  correctSignals: number;
  accuracyRate: number;
  highConfidenceAccuracy: number;
  bySignalType: Record<string, { total: number; correct: number }>;
}
