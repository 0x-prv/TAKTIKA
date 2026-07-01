import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function generateInsights(match: {
  fixtureId: number;
  homeTeam: string;
  awayTeam: string;
  minute: number;
  homeScore: number;
  awayScore: number;
}) {
  await supabase
    .from("match_insights")
    .upsert({
      fixture_id: match.fixtureId,

      story: `${match.homeTeam} ${match.homeScore}-${match.awayScore} ${match.awayTeam}`,

      momentum: 50,

      home_win: 40,

      draw: 30,

      away_win: 30,

      watch_next: [
        "Waiting for AI..."
      ],

      tactical: "Waiting for AI...",

      updated_at: new Date().toISOString(),
    });
}