import { supabase } from "../lib/supabase";
import { generateMatchStory, generateWatchNext, generateTacticalBreakdown, generateRecommendation, generateConfidence } from "../lib/groq";
import { calculateWinProbability } from "../lib/probability";
import { logAgentEvent } from "../lib/agentLog";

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
      logAgentEvent({
        actionType: "insight_debounced",
        title: `Skipped insight regeneration for ${match.homeTeam} vs ${match.awayTeam}`,
        detail: `Last generation was ${Math.round((now - last) / 1000)}s ago — debouncing to avoid redundant AI calls (${DEBOUNCE_MS / 1000}s window).`,
        status: "info",
        fixtureId: match.fixtureId,
      });
      return;
    }
    lastGeneratedAt.set(match.fixtureId, now);

    logAgentEvent({
      actionType: "insight_generation_start",
      title: `Generating fresh insights for ${match.homeTeam} vs ${match.awayTeam}`,
      detail: `Running 5 parallel AI analyses: match story, watch-next, tactical breakdown, recommendation, confidence.`,
      status: "info",
      fixtureId: match.fixtureId,
    });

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

    const [story, watchNext, tactical, recommendation, confidence] = await Promise.all([
      generateMatchStory({
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        minute: match.minute,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
      }),
      generateWatchNext({
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        minute: match.minute,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
      }),
      generateTacticalBreakdown({
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        minute: match.minute,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
      }),
      generateRecommendation({
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        minute: match.minute,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
      }),
      // Ngayon totoong AI call na rin ito — may fallback pa rin sa formula kung mag-fail
      generateConfidence({
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        minute: match.minute,
        homeScore: match.homeScore,
        awayScore: match.awayScore,
      }),
    ]);

    // Momentum: derive mula sa win probability skew (home vs away, draw excluded)
    // Halimbawa: home_win=45, away_win=25 → home momentum mas mataas
    const homeAwayTotal = winProb.homeWin + winProb.awayWin;
    const homeMomentum = homeAwayTotal > 0
      ? Math.round((winProb.homeWin / homeAwayTotal) * 100)
      : 50;
    const awayMomentum = 100 - homeMomentum;

    const { error: insightsUpsertError } = await supabase.from("match_insights").upsert({
      fixture_id: match.fixtureId,
      story: story || "Match story unavailable.",
      watch_next: watchNext,
      tactical: tactical,
      recommendation: recommendation,
      confidence: confidence,
      momentum: homeMomentum,
      momentum_away: awayMomentum,
      home_win: winProb.homeWin,
      draw: winProb.draw,
      away_win: winProb.awayWin,
      updated_at: new Date().toISOString(),
    }, { onConflict: "fixture_id" });

    if (insightsUpsertError) {
      console.error("❌ match_insights upsert error:", insightsUpsertError);
    } else {
      console.log(`✅ match_insights row saved for fixture ${match.fixtureId}`);
    }

    console.log(
      `🧠 Insights saved for fixture ${match.fixtureId} (story: ${!!story}, watchNext: ${watchNext.length}, tactical: ${!!tactical}, momentum: ${homeMomentum}/${awayMomentum}, win%: ${winProb.homeWin}/${winProb.draw}/${winProb.awayWin})`
    );

    logAgentEvent({
      actionType: "insight_generation_complete",
      title: `Insights updated for ${match.homeTeam} vs ${match.awayTeam}`,
      detail: `Win probability ${winProb.homeWin}/${winProb.draw}/${winProb.awayWin}% · Momentum ${homeMomentum}/${awayMomentum} · Confidence ${confidence}%.`,
      status: "success",
      fixtureId: match.fixtureId,
    });
  } catch (err) {
    console.error("generateAndSaveInsights error:", err);
    logAgentEvent({
      actionType: "insight_generation_complete",
      title: `Insight generation failed for ${match.homeTeam} vs ${match.awayTeam}`,
      detail: err instanceof Error ? err.message : String(err),
      status: "error",
      fixtureId: match.fixtureId,
    });
  }
}