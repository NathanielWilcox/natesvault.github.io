import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createSpotifyPricingSnapshot } from '../src/pricingScraper.mjs'

const sourceUrl = 'https://www.spotify.com/us/premium/'
const outputPath = resolve(dirname(fileURLToPath(import.meta.url)), '../src/pricingSnapshot.json')

const response = await fetch(sourceUrl, {
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VaultPricingSnapshot/1.0)' },
  signal: AbortSignal.timeout(15_000),
})

if (!response.ok) {
  throw new Error(`Spotify pricing request failed with HTTP ${response.status}`)
}

const html = await response.text()
const snapshot = createSpotifyPricingSnapshot(html)
await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
console.log(`Updated ${snapshot.tools[0].plans.length} Spotify plans from ${sourceUrl}`)
