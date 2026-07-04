'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'

export default function LiveRefresher({ matchId }: { matchId: number }) {
  const router = useRouter()

  useEffect(() => {
    const matchChannel = supabase
      .channel(`match-refresh-${matchId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'matches', filter: `fixture_id=eq.${matchId}` },
        () => router.refresh()
      )
      .subscribe()

    const insightChannel = supabase
      .channel(`insight-refresh-${matchId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'match_insights', filter: `fixture_id=eq.${matchId}` },
        () => router.refresh()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(matchChannel)
      supabase.removeChannel(insightChannel)
    }
  }, [matchId, router])

  return null
}
