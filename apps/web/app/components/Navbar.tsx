import Link from 'next/link'
import WalletBadge from './WalletBadge'

export default function Navbar() {
  return (
    <div style={{ borderBottom: '1px solid #1a1a1a' }} className="px-6 py-4 flex items-center justify-between">
      <Link href="/" className="flex items-center gap-2 group">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center text-black font-black text-sm"
          style={{ background: '#F59E0B' }}>
          T
        </div>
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
        <WalletBadge />
      </div>
    </div>
  )
}