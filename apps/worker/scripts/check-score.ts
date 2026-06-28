import dotenv from 'dotenv'
import path from 'path'
dotenv.config({ path: path.resolve(process.cwd(), '.env') })

const TXLINE_BASE_URL = 'https://txline.txodds.com'
const JWT = process.env.TXLINE_JWT!
const API_TOKEN = process.env.TXLINE_API_TOKEN!

const headers = {
  Authorization: `Bearer ${JWT}`,
  'X-Api-Token': API_TOKEN,
  'Content-Type': 'application/json',
}

async function main() {
  // Croatia vs Ghana — fixture 17588245
  const res = await fetch(`${TXLINE_BASE_URL}/api/scores/snapshot/17588245`, { headers })
  console.log('Status:', res.status)
  const text = await res.text()
  console.log('Raw response:', text)
}

main()