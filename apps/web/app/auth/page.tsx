'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useWalletAuth } from '@/hooks/useWalletAuth'

export default function AuthPage() {
  const router = useRouter()
  const { status, errorMessage, connectAndAuthenticate } = useWalletAuth()

  // Ang auth page ay standalone, walang ibang laman — kaya dito lang tayo
  // mag-redirect pabalik sa homepage pagkatapos mag-success (sa ibang pages,
  // mananatili lang ang user sa parehong page pagkatapos mag-connect).
  useEffect(() => {
    if (status === 'success') {
      router.push('/')
    }
  }, [status, router])

  const isLoading = status === 'connecting' || status === 'signing' || status === 'verifying'

  const loadingLabel = {
    connecting: 'Connecting to Phantom...',
    signing: 'Waiting for signature...',
    verifying: 'Verifying...',
    idle: '',
    success: '',
    error: '',
  }[status]

  return (
    <main
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: '#0a0f1e' }}
    >
      <div className="w-full max-w-sm text-center">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-black"
            style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)' }}
          >
            T
          </div>
        </div>

        <h1 className="text-2xl font-bold text-white mb-2">TAKTIKA</h1>
        <p className="text-sm mb-2" style={{ color: 'rgba(255,255,255,0.4)' }}>
          Connect your Solana wallet to vote on match predictions and chat with the AI assistant.
        </p>
        <p className="text-xs mb-10" style={{ color: 'rgba(255,255,255,0.25)' }}>
          Browsing scores, insights, and the Agent Console is always free, no wallet needed.
        </p>

        {/* Connect button */}
        <button
          onClick={connectAndAuthenticate}
          disabled={isLoading}
          className="w-full rounded-xl px-6 py-4 font-bold text-sm transition-all flex items-center justify-center gap-2"
          style={{
            background: isLoading ? '#1a1a1a' : '#F59E0B',
            color: isLoading ? 'rgba(255,255,255,0.4)' : '#000',
            border: '1px solid #2a2a2a',
          }}
        >
          {isLoading ? (
            <>
              <span
                className="w-4 h-4 rounded-full border-2 animate-spin"
                style={{ borderColor: 'rgba(255,255,255,0.3)', borderTopColor: '#F59E0B' }}
              />
              {loadingLabel}
            </>
          ) : (
            <>👻 Connect Phantom Wallet</>
          )}
        </button>

        {/* Error message */}
        {status === 'error' && errorMessage && (
          <p
            className="text-xs mt-4 px-4 py-3 rounded-lg"
            style={{ background: 'rgba(239,68,68,0.08)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.2)' }}
          >
            {errorMessage}
          </p>
        )}

        {/* Phantom install link — lumalabas lang kung wallet-not-installed error */}
        {status === 'error' && errorMessage?.includes('not installed') && (
          <a
            href="https://phantom.app/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs mt-3 inline-block underline"
            style={{ color: 'rgba(255,255,255,0.4)' }}
          >
            Get Phantom Wallet →
          </a>
        )}
      </div>
    </main>
  )
}