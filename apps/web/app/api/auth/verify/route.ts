import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import nacl from 'tweetnacl'
import bs58 from 'bs58'
import { createSessionToken, SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from '@/lib/session'

// Server-side lang gagamitin ito — service role key, hindi kailanman i-eexpose sa client
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://example.supabase.co',
  process.env.SUPABASE_SERVICE_ROLE_KEY || 'demo-service-role-key'
)

const MAX_MESSAGE_AGE_MS = 5 * 60 * 1000 // 5 minutes — proteksyon laban sa replay attacks

export async function POST(req: NextRequest) {
  try {
    const { message, signature, publicKey } = await req.json()

    if (!message || !signature || !publicKey) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // 1. I-check kung hindi pa expired ang message (based sa timestamp na naka-embed dito)
    const timestampMatch = message.match(/Timestamp: (\d+)/)
    if (!timestampMatch) {
      return NextResponse.json({ error: 'Invalid message format' }, { status: 400 })
    }
    const messageTimestamp = parseInt(timestampMatch[1], 10)
    const age = Date.now() - messageTimestamp
    if (age > MAX_MESSAGE_AGE_MS || age < 0) {
      return NextResponse.json({ error: 'Challenge expired, please try again' }, { status: 401 })
    }

    // 2. I-verify ang signature gamit ang public key — ito ang aktwal na cryptographic proof
    const messageBytes = new TextEncoder().encode(message)
    const signatureBytes = bs58.decode(signature)
    const publicKeyBytes = bs58.decode(publicKey)

    const isValid = nacl.sign.detached.verify(messageBytes, signatureBytes, publicKeyBytes)

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    // 3. Gumawa o kunin ang user sa Supabase, gamit ang service role (naka-bypass sa RLS)
    const { data: existingUser, error: fetchError } = await supabaseAdmin
      .from('wallet_users')
      .select('*')
      .eq('wallet_address', publicKey)
      .maybeSingle()

    if (fetchError) {
      console.error('Supabase fetch error:', fetchError)
      return NextResponse.json({ error: 'Database error' }, { status: 500 })
    }

    if (existingUser) {
      // Returning user — i-update ang last_login_at
      await supabaseAdmin
        .from('wallet_users')
        .update({ last_login_at: new Date().toISOString() })
        .eq('wallet_address', publicKey)
    } else {
      // Bagong user — gumawa ng row
      const { error: insertError } = await supabaseAdmin
        .from('wallet_users')
        .insert({ wallet_address: publicKey })

      if (insertError) {
        console.error('Supabase insert error:', insertError)
        return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
      }
    }

    // 4. Gumawa ng session token at i-set bilang httpOnly cookie
    const sessionToken = await createSessionToken(publicKey)

    const response = NextResponse.json({ success: true, walletAddress: publicKey })
    response.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: SESSION_MAX_AGE_SECONDS,
      path: '/',
    })

    return response
  } catch (err) {
    console.error('Verify route error:', err)
    return NextResponse.json({ error: 'Verification failed' }, { status: 500 })
  }
}