import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { createSpotifyPricingSnapshot, mergePricingSnapshots } from '../src/pricingScraper.mjs'

const sourceUrl = 'https://www.spotify.com/us/premium/'
const sourceDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '../src')
const outputPath = resolve(sourceDirectory, 'pricingSnapshot.json')
const manualPath = resolve(sourceDirectory, 'manualPricingSnapshot.json')

const response = await fetch(sourceUrl, {
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VaultPricingSnapshot/1.0)' },
  signal: AbortSignal.timeout(15_000),
})

if (!response.ok) {
  throw new Error(`Spotify pricing request failed with HTTP ${response.status}`)
}

const html = await response.text()
const scrapedSnapshot = createSpotifyPricingSnapshot(html)
const manualSnapshot = JSON.parse(await readFile(manualPath, 'utf8'))
if (typeof manualSnapshot !== 'object' || manualSnapshot === null
  || manualSnapshot.schemaVersion !== 1 || !Array.isArray(manualSnapshot.tools)
  || manualSnapshot.tools.some((tool) => typeof tool !== 'object'
    || tool === null || tool.pricingMethod !== 'manual')) {
  throw new Error('Manual pricing snapshot must contain schema version 1 and manual pricing records.')
}

const snapshot = mergePricingSnapshots(scrapedSnapshot, manualSnapshot)

await writeFile(outputPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
console.log(`Updated ${snapshot.tools.length} tools: ${scrapedSnapshot.tools[0].plans.length} scraped, ${manualSnapshot.tools.length} manual`)
