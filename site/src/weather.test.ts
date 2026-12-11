import { describe, expect, it } from 'vitest'
import {
  formatForecastDate,
  getWeatherDescription,
  parseForecast,
} from './weather'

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
