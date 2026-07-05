'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { disconnectPhantom } from '../../lib/wallet'

function shortenAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`
}

export default function WalletBadge() {
  const router = useRouter()
  const [walletAddress, setWalletAddress] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [disconnecting, setDisconnecting] = useState(false)

  useEffect(() => {
    async function fetchMe() {
      try {
        const res = await fetch('/api/auth/me')
        if (res.ok) {
          const data = await res.json()
          setWalletAddress(data.walletAddress)
        }
      } finally {
        setLoading(false)
      }
    }
    fetchMe()
  }, [])

  async function handleDisconnect() {
    setDisconnecting(true)
    try {
      await disconnectPhantom()
      await fetch('/api/auth/logout', { method: 'POST' })
      router.refresh()
    } finally {
      setDisconnecting(false)
    }
  }

  if (loading) return null

  if (!walletAddress) {
    return (
      <button
        onClick={() => router.push('/auth')}
        className="text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5"
        style={{ background: '#F59E0B', color: '#000' }}
      >
        👻 Connect Wallet
      </button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <span
        className="text-xs font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5"
        style={{ background: '#111827', border: '1px solid rgba(255,255,255,.08)', color: 'rgba(255,255,255,0.6)' }}
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#10B981' }} />
        {shortenAddress(walletAddress)}
      </span>
      <button
        onClick={handleDisconnect}
        disabled={disconnecting}
        className="text-xs px-3 py-1.5 rounded-lg transition-all"
        style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', color: 'rgba(255,255,255,0.4)' }}
      >
        {disconnecting ? '...' : 'Disconnect'}
      </button>
    </div>
  )
}