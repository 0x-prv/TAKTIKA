import { NextRequest, NextResponse } from 'next/server'
import { verifySessionToken, SESSION_COOKIE_NAME } from '@/lib/session'

const PUBLIC_PATHS = ['/auth', '/api/auth/challenge', '/api/auth/verify']

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Payagan ang static assets at Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.match(/\.(png|jpg|jpeg|svg|ico|webp)$/)
  ) {
    return NextResponse.next()
  }

  // Payagan ang public paths (auth page mismo, at ang challenge/verify endpoints)
  const isPublicPath = PUBLIC_PATHS.some((path) => pathname.startsWith(path))
  if (isPublicPath) {
    return NextResponse.next()
  }

  // I-check ang session cookie
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value
  const session = await verifySessionToken(token)

  if (!session) {
    const authUrl = new URL('/auth', req.url)
    return NextResponse.redirect(authUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * I-match lahat ng paths maliban sa:
     * - api/auth/logout (kailangang accessible kahit walang session, para makalogout)
     */
    '/((?!api/auth/logout).*)',
  ],
}