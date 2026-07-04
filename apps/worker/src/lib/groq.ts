import { GROQ_API_KEY } from "../config/env";

interface CommentaryEvent {
  homeTeam: string;
  awayTeam: string;
  eventType: string;
  minute: number;
  homeScore: number;
  awayScore: number;
  oddsHomeBefore?: number;
  oddsHomeAfter?: number;
}

async function callGroq(systemPrompt: string, userPrompt: string, maxTokens: number): Promise<string> {
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: maxTokens,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Groq HTTP error: ${response.status} ${response.statusText} — ${errText}`);
      return "";
    }

    const data = await response.json() as any;
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      console.error("Groq unexpected response (no content):", JSON.stringify(data));
      return "";
    }

    return content.trim();
  } catch (err: any) {
    console.error("Groq call error:", err?.message ?? err, err);
    return "";
  }
}
export async function generateConfidence(match: MatchContextInput): Promise<number> {
  const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

Based on the scoreline, the score gap, and the match minute, how confident are you in your read of this match's current state and likely direction? Respond with ONLY a single whole number between 50 and 98 representing your confidence percentage. No words, no % sign, no explanation — just the number.`;

  const result = await callGroq(
    "You are TAKTIKA, an AI football analyst. Respond with ONLY a whole number, nothing else — no words, no symbols.",
    prompt,
    10
  );

  const parsed = parseInt(result.replace(/[^0-9]/g, ""), 10);

  // Kung mag-fail ang AI call o hindi valid/makatwiran ang sagot, gamitin ang dating formula bilang fallback
  if (isNaN(parsed) || parsed < 0 || parsed > 100) {
    return calculateConfidence(match);
  }

  return Math.min(98, Math.max(50, parsed));
}

export async function getCommentary(event: CommentaryEvent): Promise<string> {
  const prompt = `Match: ${event.homeTeam} vs ${event.awayTeam}
Minute: ${event.minute}'
Event: ${event.eventType}
Score: ${event.homeScore}-${event.awayScore}
${event.oddsHomeBefore ? `Odds before: ${event.homeTeam} ${event.oddsHomeBefore} → after: ${event.oddsHomeAfter}` : ""}

Give a sharp 2-sentence pundit take on what just happened and what it means for the match.`;

  return callGroq(
    "You are TAKTIKA, a sharp football pundit. Be concise, insightful, max 2 sentences. Speak like a pundit, not a robot.",
    prompt,
    100
  );
}

interface MatchStoryInput {
  homeTeam: string;
  awayTeam: string;
  minute: number;
  homeScore: number;
  awayScore: number;
}

export async function generateMatchStory(match: MatchStoryInput): Promise<string> {
  const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

Write a short 2-3 sentence AI match story summarizing how the match is unfolding so far — momentum, control, and key narrative. Speak like a sharp football analyst, not a robot.`;

  return callGroq(
    "You are TAKTIKA, an AI football analyst. Write concise, insightful match stories, max 3 sentences. Speak like a sharp analyst, not a robot.",
    prompt,
    120
  );
}

interface MatchContextInput {
  homeTeam: string;
  awayTeam: string;
  minute: number;
  homeScore: number;
  awayScore: number;
}

export async function generateWatchNext(match: MatchContextInput): Promise<string[]> {
  const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

List exactly 3 short, specific things a fan should watch for in the next 10-15 minutes of this match. Each item must be one short punchy phrase (max 10 words). Return ONLY the 3 items, one per line, no numbering, no bullets, no extra text.`;

  const raw = await callGroq(
    "You are TAKTIKA, a sharp football analyst. Output only plain lines of text, nothing else — no numbering, no markdown, no preamble.",
    prompt,
    100
  );

  if (!raw) {
    return ["Waiting for AI..."];
  }
  

  const lines = raw
    .split("\n")
    .map((line) => line.replace(/^[-*\d.\)\s]+/, "").trim())
    .filter((line) => line.length > 0)
    .slice(0, 3);

  return lines.length > 0 ? lines : ["Waiting for AI..."];
}

export async function generateTacticalBreakdown(match: MatchContextInput): Promise<string> {
  const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

Write a short 2-3 sentence tactical breakdown of how both teams are approaching this match — formation tendencies, pressing, or key tactical battles. Speak like a sharp tactical analyst, not a robot.`;

  const result = await callGroq(
    "You are TAKTIKA, an AI tactical analyst. Write concise, insightful tactical breakdowns, max 3 sentences. Speak like a sharp analyst, not a robot.",
    prompt,
    120
  );

  return result || "Tactical breakdown unavailable.";
}

export async function generateRecommendation(match: MatchContextInput): Promise<string> {
  const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

Give ONE short 2-sentence recommendation on what to watch for right now — momentum shift, tactical change, or key moment coming up. Speak like a sharp analyst.`;

  const result = await callGroq(
    "You are TAKTIKA, an AI football analyst. Give one sharp, specific recommendation, max 2 sentences.",
    prompt,
    80
  );

  return result || "Watching for key moments in the match.";
}

export function calculateConfidence(match: MatchContextInput): number {
  // Base confidence — starting point
  let confidence = 70;

  // Mas malaki ang score difference, mas sigurado tayo sino nangunguna
  const scoreDiff = Math.abs(match.homeScore - match.awayScore);
  confidence += scoreDiff * 8;

  // Mas malapit sa dulo ng laro, mas sigurado tayo
  if (match.minute > 70) confidence += 10;
  else if (match.minute > 45) confidence += 5;

  // I-limit sa pagitan ng 50 at 98
  return Math.min(98, Math.max(50, confidence));
}