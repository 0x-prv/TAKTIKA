import { supabase } from "./supabase";

export type AgentActionType =
  | "stream_connected"
  | "stream_reconnecting"
  | "stream_error"
  | "fixtures_sync_start"
  | "fixtures_sync_complete"
  | "status_cleanup"
  | "match_archived"
  | "score_event"
  | "goal_detected"
  | "card_detected"
  | "odds_shift"
  | "insight_generation_start"
  | "insight_generation_complete"
  | "insight_debounced"
  | "commentary_generated";

export type AgentEventStatus = "info" | "success" | "warning" | "error";

interface LogAgentEventInput {
  actionType: AgentActionType;
  title: string;
  detail?: string;
  status?: AgentEventStatus;
  fixtureId?: number | null;
}

/**
 * Ini-record ang bawat desisyon/action ng autonomous agent sa `agent_events` table.
 * Fire-and-forget lang ito — hindi dapat mag-crash ang buong pipeline kung mabigo
 * ang logging mismo, kaya naka-wrap sa try/catch at hindi naka-await sa mga caller.
 */
export async function logAgentEvent(input: LogAgentEventInput): Promise<void> {
  try {
    const { error } = await supabase.from("agent_events").insert({
      action_type: input.actionType,
      title: input.title,
      detail: input.detail ?? null,
      status: input.status ?? "info",
      fixture_id: input.fixtureId ?? null,
      created_at: new Date().toISOString(),
    });

    if (error) {
      console.error("⚠️ agent_events insert error:", error);
    }
  } catch (err) {
    console.error("⚠️ logAgentEvent failed:", err);
  }
}