import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

export async function GET() {
  const nonce = randomBytes(16).toString('hex')
  const timestamp = Date.now()

  const message = `Sign this message to verify your wallet ownership on Taktika.\n\nNonce: ${nonce}\nTimestamp: ${timestamp}\n\nThis request will not trigger a blockchain transaction or cost any gas.`

  return NextResponse.json({ message })
}