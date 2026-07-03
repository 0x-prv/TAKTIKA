'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  connectPhantom,
  reconnectPhantomSilently,
  signMessageWithPhantom,
  isPhantomInstalled,
  PhantomNotFoundError,
  WalletConnectionRejectedError,
  MessageSignRejectedError,
} from '@/lib/wallet'

type AuthStatus = 'idle' | 'connecting' | 'signing' | 'verifying' | 'success' | 'error'

interface UseWalletAuthReturn {
  status: AuthStatus
  errorMessage: string | null
  walletAddress: string | null
  connectAndAuthenticate: () => Promise<void>
  reset: () => void
}

export function useWalletAuth(): UseWalletAuthReturn {
  const router = useRouter()
  const [status, setStatus] = useState<AuthStatus>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [walletAddress, setWalletAddress] = useState<string | null>(null)

  const reset = useCallback(() => {
    setStatus('idle')
    setErrorMessage(null)
  }, [])

  const connectAndAuthenticate = useCallback(async () => {
    setErrorMessage(null)

    if (!isPhantomInstalled()) {
      setStatus('error')
      setErrorMessage('Phantom Wallet is not installed. Please install it to continue.')
      return
    }

    try {
      // 1. Connect
      setStatus('connecting')
      const pubKey = await connectPhantom()

      // 2. Kumuha ng challenge message mula sa server
      const challengeRes = await fetch('/api/auth/challenge')
      if (!challengeRes.ok) throw new Error('Failed to get challenge')
      const { message } = await challengeRes.json()

      // 3. Sign
      setStatus('signing')
      const { signature, publicKey } = await signMessageWithPhantom(message)

      // 4. Verify sa server
      setStatus('verifying')
      const verifyRes = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, signature, publicKey }),
      })

      if (!verifyRes.ok) {
        const data = await verifyRes.json().catch(() => ({}))
        throw new Error(data.error || 'Verification failed')
      }

      setWalletAddress(pubKey)
      setStatus('success')
      router.push('/')
      router.refresh()
    } catch (err) {
      setStatus('error')
      if (err instanceof PhantomNotFoundError) {
        setErrorMessage('Phantom Wallet is not installed. Please install it to continue.')
      } else if (err instanceof WalletConnectionRejectedError) {
        setErrorMessage('Wallet connection was cancelled.')
      } else if (err instanceof MessageSignRejectedError) {
        setErrorMessage('Message signing was cancelled.')
      } else if (err instanceof Error) {
        setErrorMessage(err.message)
      } else {
        setErrorMessage('Something went wrong. Please try again.')
      }
    }
  }, [router])

  // Sa unang load, subukang silent-reconnect para sa returning users
  useEffect(() => {
    async function trySilentReconnect() {
      const pubKey = await reconnectPhantomSilently()
      if (pubKey) {
        setWalletAddress(pubKey)
      }
    }
    trySilentReconnect()
  }, [])

  return {
    status,
    errorMessage,
    walletAddress,
    connectAndAuthenticate,
    reset,
  }
}