import { describe, expect, it } from 'vitest'
import {
  customTrailLocationsStorageKey,
  getCustomTrailLocationsStorage,
  readCustomTrailLocations,
  writeCustomTrailLocations,
} from './customTrailLocations'

const customLocation = {
  id: 'custom-snow-lake',
  name: 'Alpine Lakes',
  trailheadName: 'Snow Lake Trailhead',
  region: 'Coordinates: 47.445, -121.567',
  latitude: 47.445,
  longitude: -121.567,
}

describe('custom trail location storage', () => {
  it('reads and writes valid locations', () => {
    const values = new Map<string, string>()
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    }

    expect(writeCustomTrailLocations(storage, [customLocation])).toBeNull()
    expect(values.get(customTrailLocationsStorageKey)).toContain('Snow Lake Trailhead')
    expect(readCustomTrailLocations(storage)).toEqual({ ok: true, locations: [customLocation] })
  })

  it('reports malformed saved data and invalid coordinate ranges', () => {
    const storage = {
      getItem: () => JSON.stringify([{ ...customLocation, latitude: 91 }]),
    }

    expect(readCustomTrailLocations(storage)).toEqual({
      ok: false,
      message: 'Saved trail locations have an unsupported format.',
    })
  })

  it('reports storage read and write failures', () => {
    expect(readCustomTrailLocations({
      getItem: () => { throw new Error('Storage unavailable') },
    })).toEqual({ ok: false, message: 'Storage unavailable' })
    expect(writeCustomTrailLocations({
      setItem: () => { throw new Error('Quota exceeded') },
    }, [customLocation])).toBe('Quota exceeded')
  })

  it('handles local storage access throwing before a storage object is returned', () => {
    expect(getCustomTrailLocationsStorage(() => {
      throw new Error('Storage access blocked')
    })).toEqual({ ok: false, message: 'Storage access blocked' })
  })
})
