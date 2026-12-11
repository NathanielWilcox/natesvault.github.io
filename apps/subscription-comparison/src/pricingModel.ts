export type PricingCategory = 'ai' | 'photo' | 'music' | 'streaming' | 'gaming'
export type PricingMethod = 'scraped' | 'manual'

export interface IntroductoryOffer {
  amountMinor: number
  billingIntervalMonths: number
  durationMonths: number
  eligibility?: string
  expiresOn?: string
}

export interface PlanPrice {
  amountMinor: number
  currency: string
  billingIntervalMonths: number
  minimumCommitmentMonths: number
  introductoryOffer?: IntroductoryOffer
}

export interface SubscriptionPlan {
  id: string
  name: string
  price: PlanPrice
  includedServices?: string[]
  pros?: string[]
  cons?: string[]
}

export interface SubscriptionTool {
  id: string
  name: string
  category: PricingCategory
  market: string
  currency: string
  pricingMethod: PricingMethod
  sourceUrl: string
  observedAt: string
  plans: SubscriptionPlan[]
}

export interface PricingSnapshot {
  schemaVersion: 1
  generatedAt: string
  tools: SubscriptionTool[]
}

const pricingCategories: PricingCategory[] = ['ai', 'photo', 'music', 'streaming', 'gaming']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === 'number' && value > 0
}

function isNonNegativeInteger(value: unknown): value is number {
  return Number.isInteger(value) && typeof value === 'number' && value >= 0
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isPricingCategory(value: unknown): value is PricingCategory {
  return pricingCategories.some((category) => category === value)
}

function isPricingMethod(value: unknown): value is PricingMethod {
  return value === 'scraped' || value === 'manual'
}

function isPlanPrice(value: unknown): value is PlanPrice {
  if (!isRecord(value)
    || !isNonNegativeInteger(value.amountMinor)
    || typeof value.currency !== 'string'
    || !isPositiveInteger(value.billingIntervalMonths)
    || !isPositiveInteger(value.minimumCommitmentMonths)) {
    return false
  }

  if (value.introductoryOffer === undefined) return true

  const offer = value.introductoryOffer
  return isRecord(offer)
    && isNonNegativeInteger(offer.amountMinor)
    && isPositiveInteger(offer.billingIntervalMonths)
    && isPositiveInteger(offer.durationMonths)
    && (offer.eligibility === undefined || typeof offer.eligibility === 'string')
    && (offer.expiresOn === undefined || typeof offer.expiresOn === 'string')
}

function isPlan(value: unknown): value is SubscriptionPlan {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && isPlanPrice(value.price)
    && (value.includedServices === undefined || isStringArray(value.includedServices))
    && (value.pros === undefined || isStringArray(value.pros))
    && (value.cons === undefined || isStringArray(value.cons))
}

function isTool(value: unknown): value is SubscriptionTool {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.name === 'string'
    && isPricingCategory(value.category)
    && typeof value.market === 'string'
    && typeof value.currency === 'string'
    && isPricingMethod(value.pricingMethod)
    && typeof value.sourceUrl === 'string'
    && typeof value.observedAt === 'string'
    && Array.isArray(value.plans)
    && value.plans.every(isPlan)
}

export function isPricingSnapshot(value: unknown): value is PricingSnapshot {
  return isRecord(value)
    && value.schemaVersion === 1
    && typeof value.generatedAt === 'string'
    && Array.isArray(value.tools)
    && value.tools.every(isTool)
}

export function parsePricingSnapshot(value: unknown): PricingSnapshot {
  if (!isPricingSnapshot(value)) {
    throw new Error('Pricing snapshot has an unsupported or invalid structure.')
  }

  return value
}

export function calculatePlanCost(price: PlanPrice, targetMonths: number): number {
  if (!isPlanPrice(price)) {
    throw new Error('Plan price has an invalid billing interval, commitment, or amount.')
  }
  if (!isPositiveInteger(targetMonths)) {
    throw new Error('Cost comparison duration must be a positive whole number of months.')
  }

  const requiredMonths = Math.max(targetMonths, price.minimumCommitmentMonths)
  let elapsedMonths = 0
  let totalCost = 0

  while (elapsedMonths < requiredMonths) {
    const offer = price.introductoryOffer
    if (offer && elapsedMonths < offer.durationMonths) {
      totalCost += offer.amountMinor
      elapsedMonths += offer.billingIntervalMonths
    } else {
      totalCost += price.amountMinor
      elapsedMonths += price.billingIntervalMonths
    }
  }

  return totalCost
}
