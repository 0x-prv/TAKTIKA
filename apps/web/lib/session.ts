const SESSION_COOKIE_NAME = 'taktika_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

interface SessionPayload {
  walletAddress: string
  issuedAt: number
}

async function getSecretKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET!
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function toBase64Url(bytes: ArrayBuffer): string {
  const arr = new Uint8Array(bytes)
  let binary = ''
  for (let i = 0; i < arr.byteLength; i++) binary += String.fromCharCode(arr[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export async function createSessionToken(walletAddress: string): Promise<string> {
  const payload: SessionPayload = { walletAddress, issuedAt: Date.now() }
  const payloadStr = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  const key = await getSecretKey()
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadStr))
  const signature = toBase64Url(sigBuffer)
  return `${payloadStr}.${signature}`
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payloadStr, signature] = parts

  try {
    const key = await getSecretKey()
    const sigBytes = fromBase64Url(signature)
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(payloadStr)
    )
    if (!valid) return null

    const payload: SessionPayload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(payloadStr))
    )
    const ageSeconds = (Date.now() - payload.issuedAt) / 1000
    if (ageSeconds > SESSION_MAX_AGE_SECONDS) return null

    return payload
  } catch {
    return null
  }
}

export { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS }