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
  const res = await fetch(`${TXLINE_BASE_URL}/api/fixtures/snapshot`, { headers })
  const fixtures = await res.json() as any[]
  
  console.log('Total fixtures:', fixtures.length)
  console.log('\nFirst fixture full data:')
  console.log(JSON.stringify(fixtures[0], null, 2))
}

main()