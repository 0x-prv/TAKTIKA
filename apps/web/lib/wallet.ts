'use client'

interface PhantomProvider {
  isPhantom?: boolean
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toString(): string } }>
  disconnect: () => Promise<void>
  signMessage: (
    message: Uint8Array,
    encoding: 'utf8'
  ) => Promise<{ signature: Uint8Array; publicKey: { toString(): string } }>
}

declare global {
  interface Window {
    solana?: PhantomProvider
  }
}

export class PhantomNotFoundError extends Error {
  constructor() {
    super('Phantom Wallet is not installed')
    this.name = 'PhantomNotFoundError'
  }
}

export class WalletConnectionRejectedError extends Error {
  constructor() {
    super('Wallet connection was rejected')
    this.name = 'WalletConnectionRejectedError'
  }
}

export class MessageSignRejectedError extends Error {
  constructor() {
    super('Message signing was rejected')
    this.name = 'MessageSignRejectedError'
  }
}

function getPhantomProvider(): PhantomProvider {
  if (typeof window === 'undefined' || !window.solana?.isPhantom) {
    throw new PhantomNotFoundError()
  }
  return window.solana
}

export function isPhantomInstalled(): boolean {
  return typeof window !== 'undefined' && !!window.solana?.isPhantom
}

/**
 * Nagre-request ng connection sa Phantom Wallet.
 * Nag-return ng public key bilang string (base58).
 */
export async function connectPhantom(): Promise<string> {
  const provider = getPhantomProvider()

  try {
    const resp = await provider.connect()
    return resp.publicKey.toString()
  } catch (err: any) {
    // Phantom throws code 4001 kapag kinansela ng user ang connection
    if (err?.code === 4001) {
      throw new WalletConnectionRejectedError()
    }
    throw err
  }
}

/**
 * Nagre-request ng silent reconnect (walang popup) — ginagamit para sa
 * returning users na may na-trust nang connection dati.
 */
export async function reconnectPhantomSilently(): Promise<string | null> {
  if (!isPhantomInstalled()) return null

  try {
    const provider = getPhantomProvider()
    const resp = await provider.connect({ onlyIfTrusted: true })
    return resp.publicKey.toString()
  } catch {
    // walang trusted connection, normal lang ito, hindi error
    return null
  }
}

/**
 * Nagpapa-sign ng message gamit ang connected Phantom wallet.
 * Nag-return ng signature bilang base58 string (compatible sa tweetnacl verification).
 */
export async function signMessageWithPhantom(message: string): Promise<{
  signature: string
  publicKey: string
}> {
  const provider = getPhantomProvider()
  const encodedMessage = new TextEncoder().encode(message)

  try {
    const { signature, publicKey } = await provider.signMessage(encodedMessage, 'utf8')
    // signature ay Uint8Array — kailangan i-convert sa base58 string
    const bs58 = await import('bs58')
    return {
      signature: bs58.default.encode(signature),
      publicKey: publicKey.toString(),
    }
  } catch (err: any) {
    if (err?.code === 4001) {
      throw new MessageSignRejectedError()
    }
    throw err
  }
}

export async function disconnectPhantom(): Promise<void> {
  if (!isPhantomInstalled()) return
  const provider = getPhantomProvider()
  await provider.disconnect()
}