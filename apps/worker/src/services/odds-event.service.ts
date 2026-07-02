import { supabase } from "../lib/supabase";
import { getCommentary } from "../lib/groq";

export async function processOddsEvent(raw: any) {
  try {
    const fixtureId = raw.fixtureId ?? raw.fixture_id ?? raw.FixtureId;
    const superOddsType = raw.SuperOddsType ?? raw.superOddsType;
    const marketPeriod = raw.MarketPeriod ?? raw.marketPeriod;

    // Piliin lang natin ang totoong Home/Draw/Away market para sa BUONG LARO
    // (hindi 1st half / 2nd half lang), at 'wag ang handicaps/totals
    if (superOddsType !== "1X2_PARTICIPANT_RESULT") return;
    if (marketPeriod !== null && marketPeriod !== undefined) return;

    const priceNames: string[] = raw.PriceNames ?? raw.priceNames ?? raw.price_names ?? [];
    const prices: number[] = raw.Prices ?? raw.prices ?? [];

    const homeIdx = priceNames.findIndex((n: string) => n === "part1");
    const drawIdx = priceNames.findIndex((n: string) => n === "draw");
    const awayIdx = priceNames.findIndex((n: string) => n === "part2");

    if (homeIdx === -1) return;

    const oddsHome = prices[homeIdx] / 1000;
    const oddsDraw = prices[drawIdx] / 1000;
    const oddsAway = prices[awayIdx] / 1000;

    const { data: match } = await supabase
      .from("matches")
      .select("current_odds_home, current_odds_draw, current_odds_away, home_team, away_team, home_score, away_score, minute")
      .eq("fixture_id", fixtureId)
      .single();

    if (!match) return;

    const prevHome = match.current_odds_home ?? 0;
    const shift = Math.abs(oddsHome - prevHome);
    if (shift < 0.1) return;

    console.log(`📊 [${fixtureId}] Odds shift: ${match.home_team} ${prevHome} → ${oddsHome}`);

    await supabase.from("matches").update({
      current_odds_home: oddsHome,
      current_odds_draw: oddsDraw,
      current_odds_away: oddsAway,
      updated_at: new Date().toISOString(),
    }).eq("fixture_id", fixtureId);

    if (shift >= 0.2) {
      const { data: insertedEvent } = await supabase.from("match_events").insert({
        fixture_id: fixtureId,
        event_type: "odds_shift",
        home_team: match.home_team,
        away_team: match.away_team,
        home_score: match.home_score,
        away_score: match.away_score,
        minute: match.minute,
        odds_home_before: prevHome,
        odds_draw_before: match.current_odds_draw,
        odds_away_before: match.current_odds_away,
        odds_home_after: oddsHome,
        odds_draw_after: oddsDraw,
        odds_away_after: oddsAway,
        description: `📊 Odds shift: ${match.home_team} ${prevHome} → ${oddsHome} (${match.minute}')`,
        raw_payload: raw,
      }).select().single();

      if (insertedEvent) {
        getCommentary({
          homeTeam: match.home_team,
          awayTeam: match.away_team,
          eventType: "odds_shift",
          minute: match.minute,
          homeScore: match.home_score,
          awayScore: match.away_score,
          oddsHomeBefore: prevHome,
          oddsHomeAfter: oddsHome,
        }).then(async (commentary) => {
          if (commentary) {
            await supabase
              .from("match_events")
              .update({ ai_commentary: commentary })
              .eq("id", insertedEvent.id);
          }
        });
      }
    }
  } catch (err) {
    console.error("processOddsEvent error:", err);
  }
}