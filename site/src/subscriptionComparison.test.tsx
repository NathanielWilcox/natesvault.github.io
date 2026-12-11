import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../apps/subscription-comparison/src/App'

describe('Subscription Scout', () => {
  it('shows verified Spotify plans, cost horizons, and trade-offs', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Subscription plans' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
    const spotify = screen.getByRole('article', { name: /Spotify/ })
    expect(within(spotify).getByRole('heading', { name: 'Individual' })).toBeInTheDocument()
    expect(within(spotify).getAllByText('First month')).toHaveLength(4)
    expect(within(spotify).getAllByText('First year')).toHaveLength(4)
    expect(within(spotify).getAllByText('Three years')).toHaveLength(4)
    expect(screen.getByText('Intro price: $0.00 for 3 months')).toBeInTheDocument()
    expect(screen.getByText('$116.91')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Duo advantages' })).toHaveTextContent(
      'Two Premium accounts under one plan',
    )
    expect(screen.getByRole('region', { name: 'Duo trade-offs' })).toHaveTextContent(
      'Both members must live at the same address',
    )
  })

  it('filters by tool and plan names and offers an empty-search recovery', () => {
    render(<App />)
    const search = screen.getByRole('searchbox', { name: 'Search a tool or plan' })

    fireEvent.change(search, { target: { value: 'Spotify Family' } })
    expect(screen.getByRole('heading', { name: 'Family' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Individual' })).not.toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'Netflix' } })
    expect(screen.getByRole('heading', { name: 'Netflix' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Standard with ads' })).toBeInTheDocument()

    fireEvent.change(search, { target: { value: 'Photoshop' } })
    expect(screen.getByRole('heading', { name: 'No verified price for “Photoshop” yet' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show available pricing' }))
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
  })

  it('filters categories and shows manual pricing for bundles', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'AI tools' }))
    expect(screen.getByRole('heading', { name: 'No verified pricing in this category yet' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Spotify' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Music' }))
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Apple Music' })).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: /Spotify/ })).getByRole('link', {
      name: /Official pricing/,
    })).toHaveAttribute('href', 'https://www.spotify.com/us/premium/')
    expect(within(screen.getByRole('article', { name: /Apple Music/ })).getByText(/Manually verified/))
      .toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Streaming' }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search a tool or plan' }), {
      target: { value: 'Disney+ Hulu HBO Max' },
    })
    expect(screen.getAllByText('Includes: Disney+, Hulu, HBO Max')).toHaveLength(2)
  })

  it('labels annual prices and shows the annual upfront cost', () => {
    render(<App />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search a tool or plan' }), {
      target: { value: 'HBO Max Basic with Ads annual' },
    })

    const annualPlan = screen.getByRole('article', { name: /Basic with Ads \(annual\)/ })
    expect(within(annualPlan).getByText('/ year')).toBeInTheDocument()
    expect(within(annualPlan).getByText('Annual amount is charged upfront.')).toBeInTheDocument()
    expect(within(annualPlan).getByText('Saves 16% versus monthly billing')).toBeInTheDocument()
  })
})
