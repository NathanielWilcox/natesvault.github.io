export interface GearItem {
  id: string
  name: string
  category: string
  packed: boolean
}

export const gearStorageKey = 'the-vault.gear-inventory.v1'

export type GearReadResult =
  | { ok: true; items: GearItem[] }
  | { ok: false; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isGearItem(value: unknown): value is GearItem {
  return isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.category === 'string' &&
    typeof value.packed === 'boolean'
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown storage error.'
}

export function readGearItems(storage: Pick<Storage, 'getItem'>): GearReadResult {
  try {
    const storedValue = storage.getItem(gearStorageKey)
    if (storedValue === null) return { ok: true, items: [] }

    const parsed: unknown = JSON.parse(storedValue)
    if (!Array.isArray(parsed) || !parsed.every(isGearItem)) {
      return { ok: false, message: 'Saved gear data has an unsupported format.' }
    }

    return { ok: true, items: parsed }
  } catch (error) {
    return { ok: false, message: getErrorMessage(error) }
  }
}

export function writeGearItems(
  storage: Pick<Storage, 'setItem'>,
  items: GearItem[],
): string | null {
  try {
    storage.setItem(gearStorageKey, JSON.stringify(items))
    return null
  } catch (error) {
    return getErrorMessage(error)
  }
}

export function clearGearItems(storage: Pick<Storage, 'removeItem'>): string | null {
  try {
    storage.removeItem(gearStorageKey)
    return null
  } catch (error) {
    return getErrorMessage(error)
  }
}
