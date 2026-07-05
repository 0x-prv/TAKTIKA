import Link from 'next/link'
import WalletBadge from './WalletBadge'

export default function Navbar() {
  return (
    <div style={{ borderBottom: '1px solid #1a1a1a' }} className="px-6 py-4 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-2 group">
        <img src="/taktika-mark-tile.svg" alt="TAKTIKA" className="w-7 h-7 rounded-lg" />
        <div>
          <p className="text-sm font-bold text-white leading-none">TAKTIKA</p>
          <p className="text-xs leading-none mt-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>
            Fan Intelligence for the World Cup
          </p>
        </div>
      </Link>
      <div className="flex items-center gap-6">
        <Link href="/agent" className="text-xs text-zinc-500 hover:text-white transition uppercase tracking-widest flex items-center gap-1.5">
          <span className="relative flex h-1.5 w-1.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#10B981' }}></span>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#10B981' }}></span>
          </span>
          Agent
        </Link>
        <Link href="/leaderboard" className="text-xs text-zinc-500 hover:text-white transition uppercase tracking-widest">
          Leaderboard
        </Link>
        <span className="text-xs uppercase tracking-widest flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.25)' }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: '#F59E0B' }}></span>
          World Cup 2026
        </span>
        <div className="hidden sm:flex items-center gap-1.5 rounded-full border px-3 py-1"
  style={{ borderColor: 'rgba(245,158,11,0.25)', background: 'rgba(245,158,11,0.08)' }}>
  <span className="text-xs">⚡</span>
  <span className="text-xs font-semibold" style={{ color: '#F59E0B' }}>Live Data</span>
  <span className="text-xs" style={{ color: 'rgba(255,255,255,0.25)' }}>•</span>
  <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.5)' }}>Powered by TxLine</span>
</div>
        <WalletBadge />
      </div>
    </div>
  )
}