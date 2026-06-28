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
  // Try different endpoints
  const endpoints = [
    'standings',
    'standings/snapshot',
    'competitions/72/standings',
    'competitions/snapshot',
    'groups',
    'groups/snapshot',
  ]

  for (const endpoint of endpoints) {
    try {
      const res = await fetch(`${TXLINE_BASE_URL}/api/${endpoint}`, { headers })
      console.log(`${endpoint}: ${res.status}`)
      if (res.ok) {
        const text = await res.text()
        console.log('Response:', text.slice(0, 200))
      }
    } catch (err) {
      console.log(`${endpoint}: ERROR`)
    }
  }
}

main()