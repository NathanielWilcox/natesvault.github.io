const sourceUrl = 'https://www.spotify.com/us/premium/'
const expectedPlans = [
  {
    id: 'individual',
    name: 'Individual',
    pros: ['One Premium account', 'No household or student eligibility requirement'],
    cons: ['Covers only one person'],
  },
  {
    id: 'student',
    name: 'Student',
    pros: ['Lowest monthly rate', 'Hulu access included'],
    cons: ['Requires verification at an eligible school', 'Offer availability can change'],
  },
  {
    id: 'duo',
    name: 'Duo',
    pros: ['Two Premium accounts under one plan'],
    cons: ['Both members must live at the same address'],
  },
  {
    id: 'family',
    name: 'Family',
    pros: ['Up to six Premium accounts', 'Parental controls'],
    cons: ['Members must live at the same address'],
  },
]

function toMinorUnits(amount) {
  const [whole, fraction = ''] = amount.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2))
}

export function parseSpotifyPlanPrices(html) {
  const prices = new Map()
  const planCard = /<h3\b[^>]*>\s*(Individual|Student|Duo|Family)\s*<\/h3>([\s\S]{0,2500}?)(?=<hr\b)/gi

  for (const match of html.matchAll(planCard)) {
    const name = match[1]
    const card = match[2]
    const priceText = card.match(/\$(\d+(?:\.\d{1,2})?)\s*\/\s*(?:month(?:\s+after)?|mo(?:nth)?(?:\s+after)?)/i)?.[1]
    const offerMatch = card.match(/\$(\d+(?:\.\d{1,2})?)\s+for\s+(\d+)\s+months?/i)

    if (name && priceText) {
      prices.set(name.toLowerCase(), {
        amountMinor: toMinorUnits(priceText),
        introductoryOffer: offerMatch
          ? {
              amountMinor: toMinorUnits(offerMatch[1]),
              billingIntervalMonths: 1,
              durationMonths: Number(offerMatch[2]),
            }
          : undefined,
      })
    }
  }

  const missingPlans = expectedPlans
    .filter((plan) => !prices.has(plan.name.toLowerCase()))
    .map((plan) => plan.name)

  if (missingPlans.length > 0) {
    throw new Error(`Spotify pricing page did not expose monthly prices for: ${missingPlans.join(', ')}`)
  }

  return expectedPlans.map((plan) => {
    const currentPrice = prices.get(plan.id)
    if (!currentPrice) throw new Error(`Spotify monthly price is missing for ${plan.name}`)

    return {
      id: plan.id,
      name: plan.name,
      price: {
        amountMinor: currentPrice.amountMinor,
        currency: 'USD',
        billingIntervalMonths: 1,
        minimumCommitmentMonths: 1,
        ...(currentPrice.introductoryOffer ? { introductoryOffer: currentPrice.introductoryOffer } : {}),
      },
      pros: plan.pros,
      cons: plan.cons,
    }
  })
}

export function createSpotifyPricingSnapshot(html, observedAt = new Date().toISOString()) {
  return {
    schemaVersion: 1,
    generatedAt: observedAt,
    tools: [{
      id: 'spotify',
      name: 'Spotify',
      category: 'music',
      market: 'US',
      currency: 'USD',
      pricingMethod: 'scraped',
      sourceUrl,
      observedAt,
      plans: parseSpotifyPlanPrices(html),
    }],
  }
}

export function mergePricingSnapshots(scrapedSnapshot, manualSnapshot) {
  const toolsById = new Map(scrapedSnapshot.tools.map((tool) => [tool.id, tool]))

  for (const tool of manualSnapshot.tools) {
    if (toolsById.has(tool.id)) {
      throw new Error(`Manual pricing snapshot duplicates tool id: ${tool.id}`)
    }
    toolsById.set(tool.id, tool)
  }

  return {
    ...scrapedSnapshot,
    tools: [...toolsById.values()],
  }
}
