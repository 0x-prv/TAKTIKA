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

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const buffer =
    bytes instanceof Uint8Array ? Buffer.from(bytes) : Buffer.from(bytes)

  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function fromBase64Url(str: string): ArrayBuffer {
  const base64 = str
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(str.length / 4) * 4, '=')

  const buffer = Buffer.from(base64, 'base64')

  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer
}

export async function createSessionToken(
  walletAddress: string
): Promise<string> {
  const payload: SessionPayload = {
    walletAddress,
    issuedAt: Date.now(),
  }

  const payloadStr = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload))
  )

    const key = await getSecretKey()

  const sigBuffer = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payloadStr)
  )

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

    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(signature),
      new TextEncoder().encode(payloadStr)
    )

    if (!valid) return null

    const payload: SessionPayload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(payloadStr))
    )

    const ageSeconds = (Date.now() - payload.issuedAt) / 1000

    if (ageSeconds > SESSION_MAX_AGE_SECONDS) {
      return null
    }

    return payload
  } catch {
    return null
  }
}

export { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS }