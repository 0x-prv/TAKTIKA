import { supabase } from "../lib/supabase";
import { logAgentEvent } from "../lib/agentLog";

export async function autoStatusCleanup() {
  try {
    console.log('🧹 Running auto-status cleanup...')
    const now = new Date()
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000)

    const { data: staleMatches } = await supabase
      .from('matches')
      .select('fixture_id, home_team, away_team, status, start_time')
      .lt('start_time', twoHoursAgo.toISOString())
      .in('status', ['prematch', 'inprogress'])

    if (staleMatches && staleMatches.length > 0) {
      console.log(`🔧 Found ${staleMatches.length} stale matches to mark as finished`)
      for (const match of staleMatches) {
        await supabase
          .from('matches')
          .update({ status: 'finished', updated_at: new Date().toISOString() })
          .eq('fixture_id', match.fixture_id)
        console.log(`✅ Marked finished: ${match.home_team} vs ${match.away_team}`)
      }
      logAgentEvent({
        actionType: "status_cleanup",
        title: `Marked ${staleMatches.length} stale match(es) as finished`,
        detail: staleMatches.map(m => `${m.home_team} vs ${m.away_team}`).join(", "),
        status: "warning",
      })
    }

    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
    const { data: oldMatches } = await supabase
      .from('matches')
      .select('fixture_id, home_team, away_team, start_time')
      .eq('status', 'finished')
      .lt('start_time', twoDaysAgo.toISOString())

    if (oldMatches && oldMatches.length > 0) {
      console.log(`🗑️ Archiving ${oldMatches.length} old finished matches`)
      for (const match of oldMatches) {
        await supabase
          .from('match_events')
          .delete()
          .eq('fixture_id', match.fixture_id)
        await supabase
          .from('matches')
          .delete()
          .eq('fixture_id', match.fixture_id)
        console.log(`🗑️ Archived: ${match.home_team} vs ${match.away_team}`)
      }
      logAgentEvent({
        actionType: "match_archived",
        title: `Archived ${oldMatches.length} old match(es)`,
        detail: oldMatches.map(m => `${m.home_team} vs ${m.away_team}`).join(", "),
        status: "info",
      })
    }

    console.log('✅ Auto-status cleanup done')
  } catch (err) {
    console.error('❌ autoStatusCleanup error:', err)
  }
}