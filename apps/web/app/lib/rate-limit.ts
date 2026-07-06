const WINDOW_MS = 60_000 // 1 minute
const requestLog = new Map<string, number[]>()

// Panatilihing maliit ang Map — burahin yung mga IP na walang request
// sa loob ng huling window, kada ilang tawag.
let lastSweep = Date.now()
function sweep(now: number) {
  if (now - lastSweep < WINDOW_MS) return
  lastSweep = now
  requestLog.forEach((timestamps, key) => {
    const fresh = timestamps.filter((t: number) => now - t < WINDOW_MS)
    if (fresh.length === 0) requestLog.delete(key)
    else requestLog.set(key, fresh)
  })
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  return req.headers.get('x-real-ip') ?? 'unknown'
}

/**
 * Returns { allowed: true } kung pwede pang tumuloy ang request,
 * o { allowed: false, retryAfterSeconds } kung na-rate-limit na.
 */
export function checkRateLimit(
  key: string,
  maxRequests: number
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now()
  sweep(now)

  const timestamps = (requestLog.get(key) ?? []).filter((t) => now - t < WINDOW_MS)

  if (timestamps.length >= maxRequests) {
    const oldestInWindow = timestamps[0]
    const retryAfterSeconds = Math.ceil((WINDOW_MS - (now - oldestInWindow)) / 1000)
    return { allowed: false, retryAfterSeconds }
  }

  timestamps.push(now)
  requestLog.set(key, timestamps)
  return { allowed: true }
}