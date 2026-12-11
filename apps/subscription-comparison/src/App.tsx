import { useMemo, useState } from 'react'
import pricingData from './pricingSnapshot.json'
import {
  calculatePlanCost,
  parsePricingSnapshot,
  type PricingCategory,
  type SubscriptionPlan,
  type SubscriptionTool,
} from './pricingModel'

const snapshot = parsePricingSnapshot(pricingData)
type CategoryFilter = 'all' | PricingCategory

const categoryOptions: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All categories' },
  { id: 'ai', label: 'AI tools' },
  { id: 'photo', label: 'Photo editing' },
  { id: 'music', label: 'Music' },
  { id: 'streaming', label: 'Streaming' },
  { id: 'gaming', label: 'Gaming' },
]

function formatPrice(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amountMinor / 100)
}

function formatBillingInterval(months: number) {
  if (months === 1) return '/ month'
  if (months === 12) return '/ year'
  return `/ ${months} months`
}

function PlanCard({ tool, plan }: { tool: SubscriptionTool; plan: SubscriptionPlan }) {
  const firstMonth = calculatePlanCost(plan.price, 1)
  const firstYear = calculatePlanCost(plan.price, 12)
  const threeYears = calculatePlanCost(plan.price, 36)

  return (
    <article className="plan-card" aria-labelledby={`${tool.id}-${plan.id}-heading`}>
      <div className="plan-heading">
        <div>
          <p className="plan-kicker">PLAN</p>
          <h3 id={`${tool.id}-${plan.id}-heading`}>{plan.name}</h3>
        </div>
        <p className="recurring-price">
          <strong>{formatPrice(plan.price.amountMinor, plan.price.currency)}</strong>
          <span>{formatBillingInterval(plan.price.billingIntervalMonths)}</span>
        </p>
      </div>
      {plan.price.introductoryOffer && (
        <p className="offer-note">
          Intro price: {formatPrice(plan.price.introductoryOffer.amountMinor, plan.price.currency)}
          {' '}for {plan.price.introductoryOffer.durationMonths}
          {' '}{plan.price.introductoryOffer.durationMonths === 1 ? 'month' : 'months'}
          {plan.price.introductoryOffer.eligibility && ` (${plan.price.introductoryOffer.eligibility})`}
        </p>
      )}
      {plan.price.billingIntervalMonths > 1 && (
        <p className="commitment-note">Annual amount is charged upfront.</p>
      )}
      {plan.includedServices && plan.includedServices.length > 0 && (
        <p className="services-note">Includes: {plan.includedServices.join(', ')}</p>
      )}
      <dl className="cost-breakdown" aria-label={`${plan.name} estimated costs`}>
        <div>
          <dt>First month</dt>
          <dd>{formatPrice(firstMonth, plan.price.currency)}</dd>
        </div>
        <div>
          <dt>First year</dt>
          <dd>{formatPrice(firstYear, plan.price.currency)}</dd>
        </div>
        <div>
          <dt>Three years</dt>
          <dd>{formatPrice(threeYears, plan.price.currency)}</dd>
        </div>
      </dl>
      {plan.price.minimumCommitmentMonths > 1 && (
        <p className="commitment-note">
          Minimum commitment: {plan.price.minimumCommitmentMonths} months
        </p>
      )}
      <div className="tradeoffs">
        {plan.pros && plan.pros.length > 0 && (
          <section aria-label={`${plan.name} advantages`}>
            <h4>Pros</h4>
            <ul>{plan.pros.map((pro) => <li key={pro}>{pro}</li>)}</ul>
          </section>
        )}
        {plan.cons && plan.cons.length > 0 && (
          <section aria-label={`${plan.name} trade-offs`}>
            <h4>Cons</h4>
            <ul>{plan.cons.map((con) => <li key={con}>{con}</li>)}</ul>
          </section>
        )}
      </div>
    </article>
  )
}

function ToolCard({ tool, queryWords }: { tool: SubscriptionTool; queryWords: string[] }) {
  const plans = tool.plans.filter((plan) => {
    const searchableText = `${tool.name} ${plan.name}`.toLocaleLowerCase()
    return queryWords.length === 0 || queryWords.every((word) => searchableText.includes(word))
  })

  return (
    <article className="tool-card" aria-labelledby={`${tool.id}-heading`}>
      <header className="tool-heading">
        <div>
          <p className="tool-category">{tool.category} <span aria-hidden="true">·</span> {tool.market}</p>
          <h2 id={`${tool.id}-heading`}>{tool.name}</h2>
        </div>
        <a href={tool.sourceUrl} target="_blank" rel="noopener noreferrer">
          Official pricing <span aria-hidden="true">↗</span>
        </a>
      </header>
      <p className="snapshot-note">
        Pricing checked {new Date(tool.observedAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}.
        {' '}{tool.pricingMethod === 'scraped' ? 'Scraped from' : 'Manually verified against'} the official pricing page.
        {' '}Vendor prices and offers can change.
      </p>
      <div className="plan-grid">
        {plans.map((plan) => <PlanCard key={plan.id} tool={tool} plan={plan} />)}
      </div>
    </article>
  )
}

export default function App() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('all')
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const queryWords = normalizedQuery.split(/\s+/).filter(Boolean)
  const visibleTools = useMemo(() => snapshot.tools.filter((tool) => {
    const categoryMatches = category === 'all' || tool.category === category
    const searchableText = [tool.name, ...tool.plans.map((plan) => plan.name)].join(' ').toLocaleLowerCase()
    return categoryMatches && queryWords.every((word) => searchableText.includes(word))
  }), [category, queryWords])

  function showAvailablePricing() {
    setCategory('all')
    setQuery('')
  }

  return (
    <main className="scout-shell">
      <header className="scout-header">
        <a className="scout-brand" href="./" aria-label="Subscription Scout home">
          <span className="scout-mark" aria-hidden="true">S</span>
          <span>Subscription Scout</span>
        </a>
        <span className="market-badge">HYBRID SNAPSHOTS <span aria-hidden="true">·</span> US / USD</span>
      </header>

      <section className="hero-panel" aria-labelledby="page-title">
        <p className="eyebrow">COMPARE BEFORE YOU COMMIT</p>
        <h1 id="page-title">Know the price beyond the first month.</h1>
        <p className="hero-copy">
          Compare recurring costs, introductory offers, and plan trade-offs using official pricing pages.
        </p>
        <form className="search-form" role="search" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="tool-search">Search a tool or plan</label>
          <div className="search-control">
            <span aria-hidden="true">⌕</span>
            <input
              autoComplete="off"
              id="tool-search"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try Spotify, Photoshop, or ChatGPT"
              type="search"
              value={query}
            />
            {query && (
              <button onClick={() => setQuery('')} type="button">Clear</button>
            )}
          </div>
        </form>
      </section>

      <section className="catalog-section" aria-labelledby="catalog-title">
        <div className="catalog-heading">
          <div>
            <p className="eyebrow">BROWSE THE CATALOG</p>
            <h2 id="catalog-title">Subscription plans</h2>
          </div>
          <p>{visibleTools.length} pricing {visibleTools.length === 1 ? 'option' : 'options'}</p>
        </div>
        <div className="category-list" aria-label="Filter by category">
          {categoryOptions.map((option) => (
            <button
              aria-pressed={category === option.id}
              className={category === option.id ? 'category-button is-selected' : 'category-button'}
              key={option.id}
              onClick={() => setCategory(option.id)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>

        {visibleTools.length > 0 ? (
          <div className="tool-list">
            {visibleTools.map((tool) => <ToolCard key={tool.id} tool={tool} queryWords={queryWords} />)}
          </div>
        ) : (
          <section className="empty-panel" aria-live="polite">
            <span className="empty-icon" aria-hidden="true">⌕</span>
            <h2>{normalizedQuery ? `No verified price for “${query.trim()}” yet` : 'No verified pricing in this category yet'}</h2>
            <p>
              Prices stay out of the catalog until a reliable official source can verify them.
            </p>
            <button className="primary-button" onClick={showAvailablePricing} type="button">
              Show available pricing
            </button>
          </section>
        )}
      </section>

      <footer className="scout-footer">
        <p>Prices come from official pages and may be scraped or manually verified.</p>
        <p>Snapshot generated {new Date(snapshot.generatedAt).toLocaleDateString('en-US', { timeZone: 'UTC' })}.</p>
      </footer>
    </main>
  )
}
