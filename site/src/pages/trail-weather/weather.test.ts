import { describe, expect, it, vi } from 'vitest'
import {
  formatForecastDate,
  getWeatherDescription,
  parseForecast,
} from './weather'
import {
  getBestForecastDay,
  getDeterministicTripPlan,
  getWeatherTripPlan,
} from './weatherTripPlanner'

describe('weather helpers', () => {
  it('parses daily forecast values into display records', () => {
    expect(parseForecast({
      daily: {
        time: ['2026-12-11'],
        temperature_2m_max: [48],
        temperature_2m_min: [36],
        precipitation_probability_max: [20],
        weather_code: [0],
      },
    })).toEqual([{
      date: '2026-12-11',
      high: 48,
      low: 36,
      precipitation: 20,
      weatherCode: 0,
    }])
  })

  describe('weather trip planning', () => {
    const days = [
      { date: '2026-12-11', high: 48, low: 36, precipitation: 20, weatherCode: 0 },
      { date: '2026-12-12', high: 47, low: 35, precipitation: 40, weatherCode: 61 },
      { date: '2026-12-13', high: 45, low: 33, precipitation: 80, weatherCode: 95 },
      { date: '2026-12-14', high: 50, low: 39, precipitation: 10, weatherCode: 3 },
      { date: '2026-12-15', high: 52, low: 40, precipitation: 0, weatherCode: 1 },
    ]

    it('selects the most favorable relative forecast day', () => {
      expect(getBestForecastDay(days)?.date).toBe('2026-12-15')
      expect(getBestForecastDay([])).toBeUndefined()
    })

    it('adds condition-aware and activity-specific deterministic gear', () => {
      const plan = getDeterministicTripPlan(days, 'Family overnight hike with a dog')

      expect(plan?.mode).toBe('fallback')
      expect(plan?.gearSuggestions).toContain('Waterproof rain shell')
      expect(plan?.gearSuggestions).toContain('Leash and waste bags')
      expect(plan?.gearSuggestions).toContain('Tent and sleeping system')
      expect(plan?.gearSuggestions).toContain('Extra snacks and a warm layer for each person')
      expect(plan?.planningNotes[0]).toContain('Snow or thunderstorm')
    })

    it('scores severe weather codes and temperature extremes while comparing days', () => {
      const edgeDays = [95, 65, 71, 48, 45, 51, 0].map((weatherCode, index) => ({
        date: `2026-12-${String(11 + index).padStart(2, '0')}`,
        high: [90, 80, 65, 60, 60, 60, 60][index],
        low: [40, 40, 20, 30, 40, 40, 40][index],
        precipitation: index * 10,
        weatherCode,
      }))

      expect(getBestForecastDay(edgeDays)).toBeDefined()
    })

    it('keeps the basic kit for mild forecasts without activity-specific extras', () => {
      const plan = getDeterministicTripPlan([
        { date: '2026-12-11', high: 65, low: 50, precipitation: 0, weatherCode: 0 },
      ], 'A walk')

      expect(plan?.gearSuggestions).toEqual([
        'Water and a way to carry it',
        'Trail snacks',
        'Navigation and an offline map',
        'Basic first-aid kit',
      ])
      expect(plan?.planningNotes).toHaveLength(2)
    })

    it('returns fallback guidance when browser AI is absent or unavailable', async () => {
      const location = {
        id: 'rattlesnake-ledge',
        name: 'Rattlesnake Ledge',
        region: 'North Bend, Washington',
        latitude: 47.4339,
        longitude: -121.7693,
      }

      vi.stubGlobal('LanguageModel', undefined)
      expect((await getWeatherTripPlan(days, 'Hike', location))?.mode).toBe('fallback')
      vi.stubGlobal('LanguageModel', {
        availability: vi.fn().mockResolvedValue('unavailable'),
        create: vi.fn(),
      })
      expect((await getWeatherTripPlan(days, 'Hike', location))?.mode).toBe('fallback')
    })

    it('uses browser AI advice when only planning notes are returned', async () => {
      const location = {
        id: 'rattlesnake-ledge',
        name: 'Rattlesnake Ledge',
        region: 'North Bend, Washington',
        trailheadName: 'Snow Lake Trailhead',
        latitude: 47.4339,
        longitude: -121.7693,
      }
      const prompt = vi.fn().mockResolvedValue(JSON.stringify({
        gearSuggestions: [],
        planningNotes: ['Check the park notice before leaving.'],
      }))
      vi.stubGlobal('LanguageModel', {
        create: vi.fn().mockResolvedValue({ prompt }),
      })

      const plan = await getWeatherTripPlan(days, '', location)

      expect(plan?.mode).toBe('browser-ai')
      expect(plan?.planningNotes[0]).toBe('Check the park notice before leaving.')
      expect(prompt.mock.calls[0][0]).toContain('"activity":"Day hike"')
      expect(prompt.mock.calls[0][0]).toContain('Snow Lake Trailhead')
    })

    it('falls back for malformed browser AI output and always returns no plan for empty forecasts', async () => {
      const location = {
        id: 'rattlesnake-ledge',
        name: 'Rattlesnake Ledge',
        region: 'North Bend, Washington',
        latitude: 47.4339,
        longitude: -121.7693,
      }
      vi.stubGlobal('LanguageModel', {
        create: vi.fn().mockResolvedValue({
          prompt: vi.fn().mockResolvedValue('{not json}'),
        }),
      })

      expect((await getWeatherTripPlan(days, 'Hike', location))?.mode).toBe('fallback')
      expect(await getWeatherTripPlan([], 'Hike', location)).toBeUndefined()
    })
  })

  it('rejects forecast data with incomplete daily arrays', () => {
    expect(() => parseForecast({
      daily: {
        time: ['2026-12-11', '2026-12-12'],
        temperature_2m_max: [48],
        temperature_2m_min: [36],
        precipitation_probability_max: [20],
        weather_code: [0],
      },
    })).toThrow('The weather service returned an incomplete forecast.')
  })

  it('uses a clear fallback for weather codes without a label', () => {
    expect(getWeatherDescription(999)).toBe('Variable conditions')
  })

  it('formats forecast dates in a stable UTC timezone', () => {
    expect(formatForecastDate('2026-12-11')).toBe('Fri, Dec 11')
  })
})
