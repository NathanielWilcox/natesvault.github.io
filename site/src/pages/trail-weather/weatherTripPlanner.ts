import { getWeatherDescription, type ForecastDay, type TrailLocation } from './weather'

export interface WeatherTripPlan {
  bestDay: ForecastDay
  gearSuggestions: string[]
  planningNotes: string[]
  mode: 'browser-ai' | 'fallback'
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

function weatherPenalty(code: number): number {
  if ([95, 96, 99].includes(code)) return 55
  if ([65, 75, 82].includes(code)) return 30
  if ([71, 73].includes(code)) return 24
  if ([48].includes(code)) return 18
  if ([45].includes(code)) return 12
  if ([51, 53, 55, 61, 63, 80, 81].includes(code)) return 14
  return 0
}

function forecastScore(day: ForecastDay): number {
  const temperaturePenalty = day.high > 85 ? 15 : day.high > 78 ? 8 : day.low < 25 ? 12 : day.low < 35 ? 6 : 0
  return 100 - day.precipitation * 0.55 - weatherPenalty(day.weatherCode) - temperaturePenalty
}

export function getBestForecastDay(days: ForecastDay[]): ForecastDay | undefined {
  return days.reduce<ForecastDay | undefined>(
    (best, day) => best === undefined || forecastScore(day) > forecastScore(best) ? day : best,
    undefined,
  )
}

export function getDeterministicTripPlan(
  days: ForecastDay[],
  activity: string,
): WeatherTripPlan | undefined {
  const bestDay = getBestForecastDay(days)
  if (!bestDay) return undefined

  const gear = new Set([
    'Water and a way to carry it',
    'Trail snacks',
    'Navigation and an offline map',
    'Basic first-aid kit',
  ])
  const notes = [
    `Among the days in this forecast, ${bestDay.date} has the strongest relative weather score.`,
    'Check official trail and park alerts before leaving; this forecast is not a trail-condition report.',
  ]
  const codes = days.map((day) => day.weatherCode)

  if (days.some((day) => day.precipitation >= 30) || codes.some((code) => [51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code))) {
    gear.add('Waterproof rain shell')
    gear.add('Pack cover or dry bags')
  }
  if (days.some((day) => day.low <= 45)) {
    gear.add('Warm insulating layer')
  }
  if (days.some((day) => day.high >= 70 && day.precipitation < 40)) {
    gear.add('Sun protection: hat, sunglasses, and sunscreen')
  }
  if (days.some((day) => day.high >= 82)) {
    gear.add('Extra water and electrolytes')
  }
  if (codes.some((code) => [71, 73, 75, 95, 96, 99].includes(code))) {
    notes.unshift('Snow or thunderstorm conditions appear in the outlook. Recheck local advisories and consider changing plans.')
  }

  const normalizedActivity = activity.trim().toLowerCase()
  if (/\b(dog|dogs|pet)\b/.test(normalizedActivity)) {
    gear.add('Leash and waste bags')
  }
  if (/\b(overnight|camping|camp)\b/.test(normalizedActivity)) {
    gear.add('Tent and sleeping system')
    gear.add('Headlamp with spare batteries')
  }
  if (/\b(child|children|kid|kids|family)\b/.test(normalizedActivity)) {
    gear.add('Extra snacks and a warm layer for each person')
  }

  return {
    bestDay,
    gearSuggestions: Array.from(gear).slice(0, 12),
    planningNotes: notes,
    mode: 'fallback',
  }
}

function parseAiAdvice(raw: string): { gearSuggestions: string[]; planningNotes: string[] } | undefined {
  const jsonMatch = raw.match(/\{[\s\S]*\}/)
  if (!jsonMatch) return undefined

  const parsed: unknown = JSON.parse(jsonMatch[0])
  if (typeof parsed !== 'object' || parsed === null) return undefined
  const record = parsed as Record<string, unknown>
  const gearSuggestions = Array.isArray(record.gearSuggestions)
    ? record.gearSuggestions
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().slice(0, 100))
      .filter(Boolean)
      .slice(0, 6)
    : []
  const planningNotes = Array.isArray(record.planningNotes)
    ? record.planningNotes
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 4)
    : []

  if (gearSuggestions.length === 0 && planningNotes.length === 0) return undefined
  return { gearSuggestions, planningNotes }
}

export async function getWeatherTripPlan(
  days: ForecastDay[],
  activity: string,
  location: TrailLocation,
): Promise<WeatherTripPlan | undefined> {
  const fallback = getDeterministicTripPlan(days, activity)
  if (!fallback) return undefined

  const factory = window.LanguageModel
  if (!factory?.create) return fallback

  try {
    if (factory.availability) {
      const availability = await factory.availability({
        expectedInputs: [{ type: 'text', languages: ['en'] }],
      })
      if (availability === 'unavailable') return fallback
    }

    const model = await factory.create({
      initialPrompts: [{
        role: 'system',
        content: 'You help plan outdoor trips using only the supplied forecast. Return only JSON with gearSuggestions (string array) and planningNotes (string array). Recommend practical items tailored to the activity and conditions. Do not claim a forecast guarantees safety or invent trail conditions, forecasts, or dates. The best forecast day is calculated separately.',
      }],
    })

    try {
      const forecastSummary = days.map((day) => ({
        date: day.date,
        highF: day.high,
        lowF: day.low,
        precipitationChance: day.precipitation,
        conditions: getWeatherDescription(day.weatherCode),
      }))
      const response = await model.prompt(JSON.stringify({
        activity: activity.trim() || 'Day hike',
        location: [location.name, location.trailheadName, location.region]
          .filter((name, index, names) => name && names.indexOf(name) === index)
          .join(', '),
        forecast: forecastSummary,
        baselineGear: fallback.gearSuggestions,
        request: 'Suggest up to six additional useful items and up to four concise planning notes.',
      }))
      const advice = parseAiAdvice(response)
      if (advice) {
        return {
          ...fallback,
          gearSuggestions: Array.from(new Set([
            ...fallback.gearSuggestions,
            ...advice.gearSuggestions,
          ])).slice(0, 12),
          planningNotes: Array.from(new Set([
            ...advice.planningNotes,
            ...fallback.planningNotes,
          ])).slice(0, 5),
          mode: 'browser-ai',
        }
      }
    } finally {
      model.destroy?.()
    }
  } catch {
    return fallback
  }

  return fallback
}
