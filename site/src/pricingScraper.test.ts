import { describe, expect, it } from 'vitest'
import manualSnapshot from '../../apps/subscription-comparison/src/manualPricingSnapshot.json'
import { parsePricingSnapshot } from '../../apps/subscription-comparison/src/pricingModel'
import {
  createSpotifyPricingSnapshot,
  mergePricingSnapshots,
  parseSpotifyPlanPrices,
} from '../../apps/subscription-comparison/src/pricingScraper.mjs'

const pricingMarkup = `
  <h3>Individual</h3><p>$0 for 3 months</p><p>$12.99 / month after</p><hr>
  <h3>Student</h3><p>$0 for 1 month</p><p>$6.99 / month after</p><hr>
  <h3>Duo</h3><p>$18.99 / month</p><hr>
  <h3>Family</h3><p>$21.99 / month</p><hr>
`

describe('Spotify pricing scraper', () => {
  it('extracts recurring monthly prices into minor currency units', () => {
    expect(parseSpotifyPlanPrices(pricingMarkup).map((plan) => [
      plan.id,
      plan.price.amountMinor,
      plan.price.billingIntervalMonths,
    ])).toEqual([
      ['individual', 1299, 1],
      ['student', 699, 1],
      ['duo', 1899, 1],
      ['family', 2199, 1],
    ])
  })

  it('captures temporary introductory offers and plan trade-offs', () => {
    const [individual, student, duo] = parseSpotifyPlanPrices(pricingMarkup)

    expect(individual?.price.introductoryOffer).toEqual({
      amountMinor: 0,
      billingIntervalMonths: 1,
      durationMonths: 3,
    })
    expect(student?.price.introductoryOffer).toEqual({
      amountMinor: 0,
      billingIntervalMonths: 1,
      durationMonths: 1,
    })
    expect(duo?.pros).toContain('Two Premium accounts under one plan')
    expect(duo?.cons).toContain('Both members must live at the same address')
  })

  it('fails when the official page does not expose a required plan price', () => {
    expect(() => parseSpotifyPlanPrices('<h3>Individual</h3><p>Price unavailable</p><hr>'))
      .toThrow('Spotify pricing page did not expose monthly prices for: Individual, Student, Duo, Family')
  })

  it('records source and observation time in the static snapshot', () => {
    const snapshot = createSpotifyPricingSnapshot(pricingMarkup, '2026-12-11T00:00:00.000Z')

    expect(snapshot).toMatchObject({
      schemaVersion: 1,
      generatedAt: '2026-12-11T00:00:00.000Z',
      tools: [{
        id: 'spotify',
        category: 'music',
        market: 'US',
        pricingMethod: 'scraped',
        sourceUrl: 'https://www.spotify.com/us/premium/',
        observedAt: '2026-12-11T00:00:00.000Z',
      }],
    })
  })

  it('merges manual records without replacing or duplicating scraped records', () => {
    const scraped = createSpotifyPricingSnapshot(pricingMarkup, '2026-12-11T00:00:00.000Z')
    const manual = parsePricingSnapshot(manualSnapshot)
    const combined = mergePricingSnapshots(scraped, manual)

    expect(combined.generatedAt).toBe(scraped.generatedAt)
    expect(combined.tools.map((tool) => tool.id)).toContain('spotify')
    expect(combined.tools.map((tool) => tool.id)).toContain('netflix')
    expect(combined.tools.find((tool) => tool.id === 'netflix')?.pricingMethod).toBe('manual')
    expect(() => mergePricingSnapshots(scraped, {
      ...manual,
      tools: [...manual.tools, ...scraped.tools],
    })).toThrow('Manual pricing snapshot duplicates tool id: spotify')
  })
})
