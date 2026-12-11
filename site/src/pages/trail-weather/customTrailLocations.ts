import type { TrailLocation } from './weather'

export const customTrailLocationsStorageKey = 'the-vault.trail-weather.locations.v1'

export type CustomTrailLocationsReadResult =
  | { ok: true; locations: TrailLocation[] }
  | { ok: false; message: string }

type CustomTrailLocationsStorage = Pick<Storage, 'getItem' | 'setItem'>
type StorageAccessResult =
  | { ok: true; storage: CustomTrailLocationsStorage }
  | { ok: false; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isTrailLocation(value: unknown): value is TrailLocation {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.region === 'string' &&
    value.region.trim().length > 0 &&
    typeof value.latitude === 'number' &&
    Number.isFinite(value.latitude) &&
    value.latitude >= -90 &&
    value.latitude <= 90 &&
    typeof value.longitude === 'number' &&
    Number.isFinite(value.longitude) &&
    value.longitude >= -180 &&
    value.longitude <= 180 &&
    (value.trailheadName === undefined || typeof value.trailheadName === 'string')
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown storage error.'
}

export function getCustomTrailLocationsStorage(
  getStorage: () => CustomTrailLocationsStorage = () => window.localStorage,
): StorageAccessResult {
  try {
    return { ok: true, storage: getStorage() }
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) }
  }
}

export function readCustomTrailLocations(
  storage: Pick<Storage, 'getItem'>,
): CustomTrailLocationsReadResult {
  try {
    const storedValue = storage.getItem(customTrailLocationsStorageKey)
    if (storedValue === null) return { ok: true, locations: [] }

    const parsed: unknown = JSON.parse(storedValue)
    if (!Array.isArray(parsed) || !parsed.every(isTrailLocation)) {
      return { ok: false, message: 'Saved trail locations have an unsupported format.' }
    }

    return { ok: true, locations: parsed }
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) }
  }
}

export function writeCustomTrailLocations(
  storage: Pick<Storage, 'setItem'>,
  locations: TrailLocation[],
): string | null {
  try {
    storage.setItem(customTrailLocationsStorageKey, JSON.stringify(locations))
    return null
  } catch (error) {
    return getErrorMessage(error)
  }
}
