import { supabase } from "../lib/supabase";
import { generateMatchStory } from "../lib/groq";
import { calculateWinProbability } from "../lib/probability";

interface MatchForInsights {
  fixtureId: number;
  homeTeam: string;
  awayTeam: string;
  minute: number;
  homeScore: number;
  awayScore: number;
}

const DEBOUNCE_MS = 15000; // 15 seconds
const lastGeneratedAt = new Map<number, number>();

export async function generateAndSaveInsights(match: MatchForInsights) {
  try {
    const now = Date.now();
    const last = lastGeneratedAt.get(match.fixtureId) ?? 0;

    if (now - last < DEBOUNCE_MS) {
      console.log(`⏭️ Skipping insights for fixture ${match.fixtureId} (debounced)`);
      return;
    }
    lastGeneratedAt.set(match.fixtureId, now);

    // Single query — kunin lang ang odds columns na kailangan
    const { data: oddsRow } = await supabase
      .from("matches")
      .select("current_odds_home, current_odds_draw, current_odds_away")
      .eq("fixture_id", match.fixtureId)
      .single();

    const winProb = calculateWinProbability(
      oddsRow?.current_odds_home ?? null,
      oddsRow?.current_odds_draw ?? null,
      oddsRow?.current_odds_away ?? null
    );

    const story = await generateMatchStory({
      homeTeam: match.homeTeam,
      awayTeam: match.awayTeam,
      minute: match.minute,
      homeScore: match.homeScore,
      awayScore: match.awayScore,
    });

    await supabase.from("match_insights").upsert({
      fixture_id: match.fixtureId,
      story: story || undefined,
      home_win: winProb.homeWin,
      draw: winProb.draw,
      away_win: winProb.awayWin,
      updated_at: new Date().toISOString(),
    }, { onConflict: "fixture_id" });

    console.log(`🧠 Insights saved for fixture ${match.fixtureId} (story: ${!!story}, win%: ${winProb.homeWin}/${winProb.draw}/${winProb.awayWin})`);
  } catch (err) {
    console.error("generateAndSaveInsights error:", err);
  }
}