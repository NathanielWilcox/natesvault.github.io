import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getDeterministicPackingSuggestions,
  getPackingSuggestions,
} from '../../apps/gear-inventory/src/packingSuggestions'

describe('packing suggestions', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('creates contextual fallback suggestions and excludes existing items', () => {
    const suggestions = getDeterministicPackingSuggestions(
      [{ name: 'Water bottle', category: 'Camping' }],
      'Cold rainy Ren Faire weekend',
    )

    expect(suggestions.map((suggestion) => suggestion.name)).toContain('Rain jacket')
    expect(suggestions.map((suggestion) => suggestion.name)).toContain('Warm gloves')
    expect(suggestions.map((suggestion) => suggestion.name)).toContain('Costume repair kit')
    expect(suggestions.map((suggestion) => suggestion.name)).not.toContain('Water bottle')
  })

  it('uses fallback suggestions when browser AI is unavailable', async () => {
    vi.stubGlobal('LanguageModel', undefined)
    const result = await getPackingSuggestions([], 'camping trip')

    expect(result.mode).toBe('fallback')
    expect(result.suggestions.length).toBeGreaterThan(0)
  })

  it('uses browser AI when it is available and parseable', async () => {
    const destroy = vi.fn()
    const prompt = vi.fn().mockResolvedValue(JSON.stringify([
      { name: 'Storm lantern', category: 'Camping', reason: 'Adds light during a storm.' },
    ]))
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({ prompt, destroy }),
    })

    const result = await getPackingSuggestions([], 'rainy camping trip')

    expect(result.mode).toBe('browser-ai')
    expect(result.suggestions[0]).toMatchObject({
      name: 'Storm lantern',
      category: 'Camping',
    })
    expect(prompt).toHaveBeenCalledOnce()
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('falls back when browser AI availability is unavailable', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('unavailable'),
      create: vi.fn(),
    })

    const result = await getPackingSuggestions([], 'hiking trip')

    expect(result.mode).toBe('fallback')
    expect(result.suggestions.length).toBeGreaterThan(0)
  })

  it('falls back when browser AI creation or prompting fails', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockRejectedValue(new Error('model unavailable')),
    })

    const result = await getPackingSuggestions([], 'hiking trip')

    expect(result.mode).toBe('fallback')
  })

  it('falls back when browser AI returns malformed JSON', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue('No suggestions are available.'),
      }),
    })

    const result = await getPackingSuggestions([], 'camping trip')

    expect(result.mode).toBe('fallback')
  })

  it('falls back when browser AI suggests only items already in the inventory', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockResolvedValue(JSON.stringify([
          { name: 'Tent', category: 'Camping', reason: 'Shelter.' },
        ])),
      }),
    })

    const result = await getPackingSuggestions(
      [{ name: 'Tent', category: 'Camping' }],
      'camping trip',
    )

    expect(result.mode).toBe('fallback')
  })

  it('falls back when browser AI prompting rejects', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({
        prompt: vi.fn().mockRejectedValue(new Error('prompt failed')),
      }),
    })

    const result = await getPackingSuggestions([], 'hiking trip')

    expect(result.mode).toBe('fallback')
  })
})
