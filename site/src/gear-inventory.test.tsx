import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import GearInventoryApp from '../../apps/gear-inventory/src/App'
import { gearStorageKey } from '../../apps/gear-inventory/src/storage'

function addItem(name: string, category = 'Camping') {
  fireEvent.change(screen.getByLabelText('Item name'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Category'), { target: { value: category } })
  fireEvent.click(screen.getByRole('button', { name: 'Add to inventory' }))
}

describe('Field Kit inventory', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.stubGlobal('crypto', { randomUUID: vi.fn().mockReturnValue('gear-item-1') })
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('creates, packs, edits, filters, removes, and persists inventory items', () => {
    render(<GearInventoryApp />)
    addItem(' Tent ')

    expect(screen.getByText('Tent')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Saved on this device.')
    expect(JSON.parse(window.localStorage.getItem(gearStorageKey) ?? '[]')).toEqual([
      { id: 'gear-item-1', name: 'Tent', category: 'Camping', packed: false },
    ])

    fireEvent.click(screen.getByRole('button', { name: 'To pack' }))
    const tentRow = screen.getByText('Tent').closest('li')
    expect(tentRow).not.toBeNull()
    fireEvent.click(within(tentRow as HTMLElement).getByRole('checkbox'))

    expect(screen.getByRole('button', { name: 'Packed' })).toHaveAttribute('aria-pressed', 'false')
    expect(JSON.parse(window.localStorage.getItem(gearStorageKey) ?? '[]')[0].packed).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Packed' }))
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Edit item name' }), {
      target: { value: 'Canvas tent' },
    })
    fireEvent.change(screen.getByRole('combobox', { name: 'Edit item category' }), {
      target: { value: 'Other' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByText('Canvas tent')).toBeInTheDocument()
    expect(screen.getByText('Other', { selector: '.gear-item-category' })).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem(gearStorageKey) ?? '[]')[0]).toMatchObject({
      name: 'Canvas tent',
      category: 'Other',
      packed: true,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByText('Nothing is packed yet. Check an item off when it is ready.')).toBeInTheDocument()
    expect(JSON.parse(window.localStorage.getItem(gearStorageKey) ?? '[]')).toEqual([])
  })

  it('rejects empty names and gives filter-specific empty guidance', () => {
    render(<GearInventoryApp />)

    fireEvent.click(screen.getByRole('button', { name: 'Add to inventory' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter an item name before adding it.')

    fireEvent.click(screen.getByRole('button', { name: 'Packed' }))
    expect(screen.getByText('Nothing is packed yet. Check an item off when it is ready.')).toBeInTheDocument()
  })

  it('requires an explicit reset before replacing unreadable saved data', () => {
    window.localStorage.setItem(gearStorageKey, 'not-json')
    render(<GearInventoryApp />)

    expect(screen.getByRole('alert')).toHaveTextContent('Saved gear could not be loaded')
    expect(screen.getByRole('button', { name: 'Clear saved data and start fresh' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear saved data and start fresh' }))

    expect(screen.getByRole('status')).toHaveTextContent('Saved data cleared.')
    addItem('Staff', 'Ren Faire')
    expect(JSON.parse(window.localStorage.getItem(gearStorageKey) ?? '[]')[0]).toMatchObject({
      name: 'Staff',
      category: 'Ren Faire',
    })
  })

  it('reports local storage write failures instead of claiming the list was saved', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Quota exceeded')
    })
    render(<GearInventoryApp />)
    addItem('Cook set')

    expect(screen.getByRole('alert')).toHaveTextContent('Changes could not be saved: Quota exceeded')
    expect(screen.getByText('Cook set')).toBeInTheDocument()
  })

  it('shows deterministic packing suggestions and adds one to the inventory', async () => {
    vi.stubGlobal('LanguageModel', undefined)
    render(<GearInventoryApp />)

    fireEvent.change(screen.getByLabelText('Trip or activity'), {
      target: { value: 'Rainy Ren Faire camping weekend' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Suggest items' }))

    expect(await screen.findByText(/Suggestions from the built-in fallback/)).toBeInTheDocument()
    expect(screen.getByText('Rain jacket')).toBeInTheDocument()

    const rainSuggestion = screen.getByText('Rain jacket').closest('li')
    expect(rainSuggestion).not.toBeNull()
    fireEvent.click(within(rainSuggestion as HTMLElement).getByRole('button', { name: 'Add' }))
    expect(screen.getAllByText('Rain jacket').length).toBeGreaterThan(0)
  })
})
