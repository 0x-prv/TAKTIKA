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

export async function getCommentary(event: CommentaryEvent): Promise<string> {
  try {
    const prompt = `Match: ${event.homeTeam} vs ${event.awayTeam}
Minute: ${event.minute}'
Event: ${event.eventType}
Score: ${event.homeScore}-${event.awayScore}
${event.oddsHomeBefore ? `Odds before: ${event.homeTeam} ${event.oddsHomeBefore} → after: ${event.oddsHomeAfter}` : ""}

Give a sharp 2-sentence pundit take on what just happened and what it means for the match.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are TAKTIKA, a sharp football pundit. Be concise, insightful, max 2 sentences. Speak like a pundit, not a robot.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 100,
      }),
    });

    const data = await response.json() as any;
    return data.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    console.error("Groq error:", err);
    return "";
  }
}

interface MatchStoryInput {
  homeTeam: string;
  awayTeam: string;
  minute: number;
  homeScore: number;
  awayScore: number;
}

export async function generateMatchStory(match: MatchStoryInput): Promise<string> {
  try {
    const prompt = `Match: ${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}
Minute: ${match.minute}'

Write a short 2-3 sentence AI match story summarizing how the match is unfolding so far — momentum, control, and key narrative. Speak like a sharp football analyst, not a robot.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: "You are TAKTIKA, an AI football analyst. Write concise, insightful match stories, max 3 sentences. Speak like a sharp analyst, not a robot.",
          },
          { role: "user", content: prompt },
        ],
        max_tokens: 120,
      }),
    });

    const data = await response.json() as any;
    return data.choices?.[0]?.message?.content ?? "";
  } catch (err) {
    console.error("Groq match story error:", err);
    return "";
  }
}