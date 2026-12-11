import type { PricingSnapshot } from './pricingModel.js'

export function parseSpotifyPlanPrices(html: string): PricingSnapshot['tools'][number]['plans']
export function createSpotifyPricingSnapshot(html: string, observedAt?: string): PricingSnapshot
export function mergePricingSnapshots(
  scrapedSnapshot: PricingSnapshot,
  manualSnapshot: PricingSnapshot,
): PricingSnapshot
