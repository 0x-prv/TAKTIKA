import { supabase } from "../lib/supabase";
import { TXLINE_BASE_URL, API_TOKEN, getJWT } from "../lib/txline-client";

export async function syncFixtures() {
  try {
    console.log('🔄 Syncing fixtures from TxLINE...')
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

    for (const f of fixtures) {
      const fixtureId = f.FixtureId
      const startTime = new Date(f.StartTime).toISOString()
      const startMs = f.StartTime
      const competition = f.Competition ?? 'World Cup 2026'

      const twoHoursAgo = now - (2 * 60 * 60 * 1000)
      const existingStatus = startMs < twoHoursAgo ? 'finished' : startMs <= now ? 'inprogress' : 'prematch'

      await supabase.from('matches').upsert({
        fixture_id: fixtureId,
        home_team: f.Participant1,
        away_team: f.Participant2,
        start_time: startTime,
        status: existingStatus,
        home_score: 0,
        away_score: 0,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'fixture_id',
        ignoreDuplicates: false,
      })
    }

    console.log(`✅ Fixtures synced — ${fixtures.length} matches`)
  } catch (err) {
    console.error('❌ syncFixtures error:', err)
  }
}