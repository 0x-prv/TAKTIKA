import { supabase } from "../lib/supabase";
import { TXLINE_BASE_URL, API_TOKEN, getJWT } from "../lib/txline-client";
import { logAgentEvent } from "../lib/agentLog";

export async function syncFixtures() {
  try {
    console.log('🔄 Syncing fixtures from TxLINE...')
    logAgentEvent({
      actionType: "fixtures_sync_start",
      title: "Syncing fixtures from TxLINE",
      detail: "Checking for new or updated World Cup fixtures.",
      status: "info",
    })
    const jwt = await getJWT()

    const res = await fetch(`${TXLINE_BASE_URL}/api/fixtures/snapshot`, {
      headers: {
        Authorization: `Bearer ${jwt}`,
        'X-Api-Token': API_TOKEN,
        'Content-Type': 'application/json',
      }
    })

    if (!res.ok) {
      console.error('❌ Fixtures sync failed:', res.status)
      return
    }

    const fixtures = await res.json() as any[]
    if (!Array.isArray(fixtures) || fixtures.length === 0) return

    console.log(`📦 Got ${fixtures.length} fixtures from TxLINE`)

    const now = Date.now()
    const fixtureIds = fixtures.map(f => f.FixtureId)

    // 1. Alamin muna kung alin sa mga fixtures na 'to ay EXISTING na sa DB
    const { data: existingRows, error: existingError } = await supabase
      .from('matches')
      .select('fixture_id')
      .in('fixture_id', fixtureIds)

    if (existingError) {
      console.error('❌ Failed to check existing fixtures:', existingError)
      return
    }

    const existingIds = new Set((existingRows ?? []).map(r => r.fixture_id))

    const newFixturesPayload: any[] = []
    const existingFixturesPayload: any[] = []

    for (const f of fixtures) {
      const fixtureId = f.FixtureId
      const startTime = new Date(f.StartTime).toISOString()
      const startMs = f.StartTime
      const competition = f.Competition ?? 'World Cup 2026'

      const twoHoursAgo = now - (2 * 60 * 60 * 1000)
      const existingStatus = startMs < twoHoursAgo ? 'finished' : startMs <= now ? 'inprogress' : 'prematch'

      if (existingIds.has(fixtureId)) {
        // 2. EXISTING na match — HUWAG hawakan ang home_score/away_score
        existingFixturesPayload.push({
          fixture_id: fixtureId,
          home_team: f.Participant1,
          away_team: f.Participant2,
          start_time: startTime,
          status: existingStatus,
          updated_at: new Date().toISOString(),
        })
      } else {
        // 3. BAGONG match — okay lang mag-default sa 0-0
        newFixturesPayload.push({
          fixture_id: fixtureId,
          home_team: f.Participant1,
          away_team: f.Participant2,
          start_time: startTime,
          status: existingStatus,
          home_score: 0,
          away_score: 0,
          updated_at: new Date().toISOString(),
        })
      }
    }

    if (newFixturesPayload.length > 0) {
      const { error: insertError } = await supabase
        .from('matches')
        .upsert(newFixturesPayload, {
          onConflict: 'fixture_id',
          ignoreDuplicates: false,
        })
      if (insertError) console.error('❌ Failed to upsert new fixtures:', insertError)
    }

    if (existingFixturesPayload.length > 0) {
      const { error: updateError } = await supabase
        .from('matches')
        .upsert(existingFixturesPayload, {
          onConflict: 'fixture_id',
          ignoreDuplicates: false,
        })
      if (updateError) console.error('❌ Failed to update existing fixtures:', updateError)
    }

    console.log(`✅ Fixtures synced — ${newFixturesPayload.length} new, ${existingFixturesPayload.length} updated`)
    logAgentEvent({
      actionType: "fixtures_sync_complete",
      title: `Fixtures synced: ${newFixturesPayload.length} new, ${existingFixturesPayload.length} updated`,
      detail: newFixturesPayload.length > 0
        ? `Added ${newFixturesPayload.length} new fixture(s) to the database.`
        : "No new fixtures — existing schedule refreshed.",
      status: "success",
    })
  } catch (err) {
    console.error('❌ syncFixtures error:', err)
    logAgentEvent({
      actionType: "fixtures_sync_complete",
      title: "Fixtures sync failed",
      detail: err instanceof Error ? err.message : String(err),
      status: "error",
    })
  }
}