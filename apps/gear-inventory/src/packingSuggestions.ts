export interface PackingSuggestion {
  name: string
  category: 'Camping' | 'Ren Faire' | 'Kitchen' | 'Other'
  reason: string
}

export interface PackingSuggestionResult {
  mode: 'browser-ai' | 'fallback'
  suggestions: PackingSuggestion[]
}

interface BrowserLanguageModel {
  prompt(input: string): Promise<string>
  destroy?: () => void
}

interface BrowserLanguageModelFactory {
  availability?: (options?: object) => Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>
  create?: (options?: object) => Promise<BrowserLanguageModel>
}

declare global {
  interface Window {
    LanguageModel?: BrowserLanguageModelFactory
  }
}

interface InventoryItem {
  name: string
  category: string
}

const baseSuggestions: PackingSuggestion[] = [
  { name: 'Water bottle', category: 'Camping', reason: 'A reliable basic item for every trip.' },
  { name: 'First aid kit', category: 'Camping', reason: 'Useful for minor cuts, blisters, and unexpected delays.' },
  { name: 'Headlamp', category: 'Camping', reason: 'Provides hands-free light around camp or in low light.' },
]

const contextualSuggestions: Array<{
  terms: string[]
  suggestion: PackingSuggestion
}> = [
  {
    terms: ['camp', 'tent', 'hike', 'weekend', 'outdoors'],
    suggestion: { name: 'Sleeping bag', category: 'Camping', reason: 'Adds warmth and a consistent sleeping setup.' },
  },
  {
    terms: ['rain', 'wet', 'storm'],
    suggestion: { name: 'Rain jacket', category: 'Camping', reason: 'Adds a practical layer for wet weather.' },
  },
  {
    terms: ['cold', 'winter', 'snow', 'freezing'],
    suggestion: { name: 'Warm gloves', category: 'Camping', reason: 'Protects hands during cold conditions.' },
  },
  {
    terms: ['hike', 'trail'],
    suggestion: { name: 'Trail snacks', category: 'Camping', reason: 'Keeps energy available during the hike.' },
  },
  {
    terms: ['ren faire', 'renfaire', 'faire', 'costume'],
    suggestion: { name: 'Costume repair kit', category: 'Ren Faire', reason: 'Handles small costume fixes during the event.' },
  },
  {
    terms: ['ren faire', 'renfaire', 'faire', 'staff'],
    suggestion: { name: 'Staff carrying strap', category: 'Ren Faire', reason: 'Makes a prop staff easier to carry safely.' },
  },
  {
    terms: ['camp', 'cook', 'kitchen', 'fire'],
    suggestion: { name: 'Camp cooking utensils', category: 'Kitchen', reason: 'Supports basic meal preparation at camp.' },
  },
]

export function getDeterministicPackingSuggestions(
  items: InventoryItem[],
  tripDescription: string,
): PackingSuggestion[] {
  const text = tripDescription.toLowerCase()
  const existingNames = new Set(items.map((item) => item.name.trim().toLowerCase()))
  const suggestions = [...baseSuggestions]

  for (const candidate of contextualSuggestions) {
    if (candidate.terms.some((term) => text.includes(term))) {
      suggestions.push(candidate.suggestion)
    }
  }

  const unique = new Map<string, PackingSuggestion>()
  for (const suggestion of suggestions) {
    const key = suggestion.name.toLowerCase()
    if (!existingNames.has(key) && !unique.has(key)) {
      unique.set(key, suggestion)
    }
  }

  return Array.from(unique.values()).slice(0, 6)
}

function parseAiSuggestions(raw: string): PackingSuggestion[] {
  const jsonMatch = raw.match(/\[[\s\S]*\]/)
  if (!jsonMatch) return []

  const parsed: unknown = JSON.parse(jsonMatch[0])
  if (!Array.isArray(parsed)) return []

  const categories = new Set(['Camping', 'Ren Faire', 'Kitchen', 'Other'])
  return parsed
    .filter((value): value is Record<string, unknown> =>
      typeof value === 'object' && value !== null)
    .map((value) => ({
      name: typeof value.name === 'string' ? value.name.trim().slice(0, 70) : '',
      category: typeof value.category === 'string' && categories.has(value.category)
        ? value.category as PackingSuggestion['category']
        : 'Other',
      reason: typeof value.reason === 'string' ? value.reason.trim().slice(0, 180) : '',
    }))
    .filter((suggestion) => suggestion.name.length > 0)
    .slice(0, 6)
}

export async function getPackingSuggestions(
  items: InventoryItem[],
  tripDescription: string,
): Promise<PackingSuggestionResult> {
  const fallback = getDeterministicPackingSuggestions(items, tripDescription)
  const factory = window.LanguageModel

  if (!factory?.create) {
    return { mode: 'fallback', suggestions: fallback }
  }

  try {
    if (factory.availability) {
      const availability = await factory.availability({
        expectedInputs: [{ type: 'text', languages: ['en'] }],
      })
      if (availability === 'unavailable') {
        return { mode: 'fallback', suggestions: fallback }
      }
    }

    const model = await factory.create({
      initialPrompts: [{
        role: 'system',
        content: 'Suggest practical packing items. Return only a JSON array. Each item has name, category, and reason. Use categories Camping, Ren Faire, Kitchen, or Other.',
      }],
    })

    try {
      const inventoryNames = items.map((item) => item.name).join(', ') || 'none'
      const raw = await model.prompt(
        `Trip: ${tripDescription.trim() || 'General outing'}\nExisting items: ${inventoryNames}\nReturn up to six missing items.`,
      )
      const aiSuggestions = parseAiSuggestions(raw)
      if (aiSuggestions.length > 0) {
        const existingNames = new Set(items.map((item) => item.name.trim().toLowerCase()))
        const missing = aiSuggestions.filter((suggestion) =>
          !existingNames.has(suggestion.name.toLowerCase()))
        if (missing.length > 0) {
          return { mode: 'browser-ai', suggestions: missing }
        }
      }
    } finally {
      model.destroy?.()
    }
  } catch {
    return { mode: 'fallback', suggestions: fallback }
  }

  return { mode: 'fallback', suggestions: fallback }
}
