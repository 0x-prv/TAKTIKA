import Link from 'next/link'

export default function NotFound() {
  return (
    <main
      className="min-h-screen flex items-center justify-center text-white px-6"
      style={{ background: '#0a0f1e' }}
    >
      <div className="text-center max-w-md">
        <div
          className="w-14 h-14 rounded-xl mx-auto mb-6"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}
        >
          <img src="/taktika-mark-tile.svg" alt="TAKTIKA" className="w-full h-full p-2" />
        </div>
        <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#F59E0B' }}>
          404
        </p>
        <h1 className="text-2xl font-black mb-3">Fixture Not Found</h1>
        <p className="text-sm mb-8" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Wala kaming makitang match o page na hinahanap mo. Baka na-move na o hindi pa live.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl px-6 py-3 text-sm font-bold text-black transition hover:scale-105"
          style={{ background: '#F59E0B' }}
        >
          Balik sa Homepage →
        </Link>
      </div>
    </main>
  )
}