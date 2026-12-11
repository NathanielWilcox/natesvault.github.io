import { describe, expect, it, vi } from 'vitest'
import {
  clearGearItems,
  gearStorageKey,
  readGearItems,
  writeGearItems,
  type GearItem,
} from '../../apps/gear-inventory/src/storage'

const sampleItem: GearItem = {
  id: 'tent',
  name: 'Tent',
  category: 'Camping',
  packed: false,
}

describe('gear storage helpers', () => {
  it('returns an empty inventory when no saved list exists', () => {
    expect(readGearItems({ getItem: () => null })).toEqual({ ok: true, items: [] })
  })

  it('loads a valid saved list', () => {
    expect(readGearItems({
      getItem: (key) => key === gearStorageKey ? JSON.stringify([sampleItem]) : null,
    })).toEqual({ ok: true, items: [sampleItem] })
  })

  it('rejects saved records with missing item fields', () => {
    expect(readGearItems({
      getItem: () => JSON.stringify([{ id: 'tent', name: 'Tent' }]),
    })).toEqual({ ok: false, message: 'Saved gear data has an unsupported format.' })
  })

  it('reports invalid JSON and storage read errors', () => {
    expect(readGearItems({ getItem: () => '{' }).ok).toBe(false)
    expect(readGearItems({
      getItem: () => { throw 'storage blocked' },
    })).toEqual({ ok: false, message: 'Unknown storage error.' })
  })

  it('writes and clears inventory data', () => {
    const setItem = vi.fn()
    const removeItem = vi.fn()

    expect(writeGearItems({ setItem }, [sampleItem])).toBeNull()
    expect(setItem).toHaveBeenCalledWith(gearStorageKey, JSON.stringify([sampleItem]))
    expect(clearGearItems({ removeItem })).toBeNull()
    expect(removeItem).toHaveBeenCalledWith(gearStorageKey)
  })

  it('returns storage write and removal errors to the app', () => {
    expect(writeGearItems({
      setItem: () => { throw new Error('Quota exceeded') },
    }, [sampleItem])).toBe('Quota exceeded')
    expect(clearGearItems({
      removeItem: () => { throw 'storage blocked' },
    })).toBe('Unknown storage error.')
  })
})
