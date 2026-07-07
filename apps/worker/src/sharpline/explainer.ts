import { GROQ_API_KEY } from "../config/env";
import { MarketSignal } from "./types";

export function fallbackExplanation(signal: Omit<MarketSignal, "explanation">): string {
  return `${signal.decision}: ${signal.match_name} ${signal.market} moved ${signal.percent_change.toFixed(1)}% (${signal.previous_odds} → ${signal.current_odds}). Rule ${signal.reason_code} classified this as ${signal.severity} because ${signal.rule_triggered}.`;
}

export async function explainSignal(signal: Omit<MarketSignal, "explanation">): Promise<string> {
  if (!GROQ_API_KEY) return fallbackExplanation(signal);
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.1-8b-instant",
        temperature: 0.2,
        max_tokens: 120,
        messages: [
          { role: "system", content: "Explain deterministic sports-market signals in plain English. Do not make betting recommendations. Do not change the decision." },
          { role: "user", content: JSON.stringify(signal) },
        ],
      }),
    });
    if (!res.ok) return fallbackExplanation(signal);
    const data = await res.json() as any;
    return data.choices?.[0]?.message?.content?.trim() || fallbackExplanation(signal);
  } catch {
    return fallbackExplanation(signal);
  }
}
