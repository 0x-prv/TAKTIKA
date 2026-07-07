import { explainSignal } from "./explainer";
import { Direction, MarketSignal, OddsSnapshot, ScoreContext, SharpLineMatch, SignalDecision, SignalSeverity, SignalType } from "./types";

type History = { odds: OddsSnapshot[]; scoreEvents: ScoreContext[]; signals: MarketSignal[] };

function pct(prev: number, curr: number) { return prev > 0 ? Math.abs((curr - prev) / prev) * 100 : 0; }
function strongest(prev: OddsSnapshot, curr: OddsSnapshot) {
  const entries = [
    ["home", prev.home_odds, curr.home_odds],
    ["draw", prev.draw_odds, curr.draw_odds],
    ["away", prev.away_odds, curr.away_odds],
  ] as const;
  return entries.map(([side, p, c]) => ({ side, p, c, change: pct(p, c), dir: c < p ? `${side}_shortening` : `${side}_drifting` })).sort((a, b) => b.change - a.change)[0];
}
function severity(change: number): SignalSeverity { return change >= 25 ? "critical" : change >= 15 ? "high" : change >= 8 ? "medium" : "low"; }
function confidence(change: number, seconds: number, hasEvent: boolean, reversal: boolean) {
  const base = Math.min(94, 45 + change * 2 + (seconds <= 60 ? 15 : 0) + (hasEvent ? 8 : 0) + (reversal ? 12 : 0));
  return Math.round(base);
}
function decision(signalType: SignalType, change: number, seconds: number, sev: SignalSeverity): SignalDecision {
  // Deterministic strategy rules: reversal within three minutes = FADE; confirmed event move = FOLLOW;
  // >12% under 60 seconds with no score event = ALERT; small/noisy moves = WATCH; otherwise FOLLOW severe sharp moves.
  if (signalType === "market_reversal") return "FADE";
  if (signalType === "post_event_move") return "FOLLOW";
  if (change > 12 && seconds <= 60) return "ALERT";
  if (sev === "low") return "WATCH";
  return change >= 18 ? "FOLLOW" : "ALERT";
}

export async function detectSignals(match: SharpLineMatch, current: OddsSnapshot, history: History): Promise<MarketSignal[]> {
  const previous = history.odds.filter(o => o.fixture_id === current.fixture_id && o.market === current.market).at(-1);
  if (!previous) return [];
  const move = strongest(previous, current);
  if (move.change < 4) return [];
  const now = new Date(current.source_timestamp).getTime();
  const then = new Date(previous.source_timestamp).getTime();
  const seconds = Math.max(1, Math.round((now - then) / 1000));
  const recentEvent = history.scoreEvents.filter(e => e.fixture_id === current.fixture_id && now - new Date(e.created_at).getTime() <= 120000).at(-1);
  const lastSignal = history.signals.filter(s => s.fixture_id === current.fixture_id && s.market === current.market).at(-1);
  const reversed = !!lastSignal && now - new Date(lastSignal.created_at).getTime() <= 180000 && lastSignal.direction.split("_")[0] === move.side && lastSignal.direction !== move.dir;
  let signal_type: SignalType = "sharp_odds_movement";
  let reason_code = "SHARP_MOVE";
  let rule_triggered = "odds moved above the deterministic noise threshold";
  if (reversed) { signal_type = "market_reversal"; reason_code = "REVERSAL_3M"; rule_triggered = "a heavy move reversed within three minutes"; }
  else if (recentEvent && ["goal", "yellow_card", "red_card"].includes(recentEvent.event_type)) { signal_type = "post_event_move"; reason_code = "EVENT_CONFIRMED"; rule_triggered = "market moved within two minutes of a confirmed goal/card event"; }
  else if (move.change > 12 && seconds <= 60) { signal_type = "steam_no_score"; reason_code = "FAST_NO_SCORE_STEAM"; rule_triggered = "odds moved more than 12% in under 60 seconds with no score event"; }
  else if (move.change >= 18) { signal_type = "consensus_shift"; reason_code = "CONSENSUS_SHIFT"; rule_triggered = "consensus price changed materially across the 1X2 market"; }
  const sev = severity(move.change);
  const conf = confidence(move.change, seconds, !!recentEvent, reversed);
  if (conf >= 85 && signal_type === "sharp_odds_movement") { signal_type = "high_confidence_anomaly"; reason_code = "HIGH_CONF_ANOMALY"; }
  const partial = {
    fixture_id: current.fixture_id,
    signal_type,
    decision: decision(signal_type, move.change, seconds, sev),
    match_name: `${match.home_team} vs ${match.away_team}`,
    market: current.market,
    previous_odds: Number(move.p.toFixed(3)),
    current_odds: Number(move.c.toFixed(3)),
    percent_change: Number(move.change.toFixed(2)),
    direction: move.dir as Direction,
    severity: sev,
    confidence: conf,
    reason_code,
    rule_triggered,
    created_at: current.source_timestamp,
  };
  return [{ ...partial, explanation: await explainSignal(partial) }];
}
