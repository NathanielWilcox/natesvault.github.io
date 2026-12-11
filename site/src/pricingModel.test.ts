import { describe, expect, it } from 'vitest'
import snapshotData from '../../apps/subscription-comparison/src/pricingSnapshot.json'
import {
  calculatePlanCost,
  isPricingSnapshot,
  parsePricingSnapshot,
  type PlanPrice,
} from '../../apps/subscription-comparison/src/pricingModel'

describe('subscription pricing model', () => {
  it('validates generated snapshots and rejects unsupported shapes', () => {
    expect(isPricingSnapshot(snapshotData)).toBe(true)
    expect(parsePricingSnapshot(snapshotData).tools[0]?.name).toBe('Spotify')
    expect(isPricingSnapshot({ schemaVersion: 2, generatedAt: '', tools: [] })).toBe(false)
    expect(() => parsePricingSnapshot({ schemaVersion: 2 })).toThrow(
      'Pricing snapshot has an unsupported or invalid structure.',
    )
  })

  it('includes introductory offers in short- and long-term totals', () => {
    const planPrice = parsePricingSnapshot(snapshotData).tools[0]?.plans[0]?.price
    if (!planPrice) throw new Error('Spotify Individual plan price is missing')

    expect(calculatePlanCost(planPrice, 1)).toBe(0)
    expect(calculatePlanCost(planPrice, 12)).toBe(11_691)
    expect(calculatePlanCost(planPrice, 36)).toBe(42_867)
  })

  it('uses full billing cycles and minimum commitments in estimates', () => {
    const annualPlan: PlanPrice = {
      amountMinor: 12_000,
      currency: 'USD',
      billingIntervalMonths: 12,
      minimumCommitmentMonths: 12,
    }

    expect(calculatePlanCost(annualPlan, 1)).toBe(12_000)
    expect(calculatePlanCost(annualPlan, 13)).toBe(24_000)
  })

  it('rejects invalid comparison durations and billing terms', () => {
    const monthlyPlan: PlanPrice = {
      amountMinor: 1_299,
      currency: 'USD',
      billingIntervalMonths: 1,
      minimumCommitmentMonths: 1,
    }

    expect(() => calculatePlanCost(monthlyPlan, 0)).toThrow(
      'Cost comparison duration must be a positive whole number of months.',
    )
    expect(() => calculatePlanCost({ ...monthlyPlan, billingIntervalMonths: 0 }, 12)).toThrow(
      'Plan price has an invalid billing interval, commitment, or amount.',
    )
  })
})
