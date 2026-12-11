import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../../apps/subscription-comparison/src/App'

describe('Subscription Scout', () => {
  it('shows verified Spotify plans, cost horizons, and trade-offs', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Subscription plans' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Individual' })).toBeInTheDocument()
    expect(screen.getAllByText('First month')).toHaveLength(4)
    expect(screen.getAllByText('First year')).toHaveLength(4)
    expect(screen.getAllByText('Three years')).toHaveLength(4)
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
    expect(screen.getByRole('heading', { name: 'No verified price for “Netflix” yet' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show available pricing' }))
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
  })

  it('filters categories and explains when no provider has verified pricing', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'AI tools' }))
    expect(screen.getByRole('heading', { name: 'No verified pricing in this category yet' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Spotify' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Music' }))
    expect(screen.getByRole('heading', { name: 'Spotify' })).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: /Spotify/ })).getByRole('link', {
      name: /Official pricing/,
    })).toHaveAttribute('href', 'https://www.spotify.com/us/premium/')
  })
})
