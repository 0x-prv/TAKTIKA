'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('TAKTIKA app error:', error)
  }, [error])

  return (
    <main
      className="min-h-screen flex items-center justify-center text-white px-6"
      style={{ background: '#0a0f1e' }}
    >
      <div className="text-center max-w-md">
        <div
          className="w-14 h-14 rounded-xl flex items-center justify-center text-xl font-black mx-auto mb-6"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}
        >
          T
        </div>
        <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#F59E0B' }}>
          May Naganap na Error
        </p>
        <h1 className="text-2xl font-black mb-3">Naka-hiccup ang TAKTIKA</h1>
        <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.4)' }}>
          May problema sa pagkuha ng live data. Subukan ulit — kadalasan ay pansamantala lang ito.
        </p>
        <button
          onClick={reset}
          className="inline-block rounded-xl px-6 py-3 text-sm font-bold text-black transition hover:scale-105"
          style={{ background: '#F59E0B' }}
        >
          Subukan Ulit →
        </button>
      </div>
    </main>
  )
}