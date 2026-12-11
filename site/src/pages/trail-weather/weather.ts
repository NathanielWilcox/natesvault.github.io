export interface TrailLocation {
  id: string
  name: string
  region: string
  latitude: number
  longitude: number
  trailheadName?: string
}

export interface ForecastDay {
  date: string
  high: number
  low: number
  precipitation: number
  weatherCode: number
}

export const trailLocations: TrailLocation[] = [
  {
    id: 'rattlesnake-ledge',
    name: 'Rattlesnake Ledge',
    region: 'North Bend, Washington',
    latitude: 47.4339,
    longitude: -121.7693,
  },
  {
    id: 'mount-si',
    name: 'Mount Si Trailhead',
    region: 'North Bend, Washington',
    latitude: 47.4866,
    longitude: -121.7232,
  },
  {
    id: 'mount-rainier',
    name: 'Paradise, Mount Rainier',
    region: 'Mount Rainier National Park, Washington',
    latitude: 46.7868,
    longitude: -121.7353,
  },
]

const weatherDescriptions: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Freezing fog',
  51: 'Drizzle',
  53: 'Drizzle',
  55: 'Heavy drizzle',
  61: 'Rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Snow',
  73: 'Snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Heavy rain showers',
  95: 'Thunderstorms',
  96: 'Thunderstorms',
  99: 'Thunderstorms',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) &&
    value.every((item) => typeof item === 'number' && Number.isFinite(item))
}

export function parseForecast(payload: unknown): ForecastDay[] {
  const daily = isRecord(payload) ? payload.daily : undefined
  if (!isRecord(daily)) {
    throw new Error('The weather service returned an unexpected forecast.')
  }

  const { time, temperature_2m_max, temperature_2m_min, precipitation_probability_max, weather_code } = daily
  if (
    !Array.isArray(time) ||
    time.length === 0 ||
    !time.every((date) => typeof date === 'string') ||
    !isNumberArray(temperature_2m_max) ||
    !isNumberArray(temperature_2m_min) ||
    !isNumberArray(precipitation_probability_max) ||
    !isNumberArray(weather_code) ||
    [temperature_2m_max, temperature_2m_min, precipitation_probability_max, weather_code]
      .some((values) => values.length !== time.length)
  ) {
    throw new Error('The weather service returned an incomplete forecast.')
  }

  return time.map((date, index) => ({
    date,
    high: temperature_2m_max[index],
    low: temperature_2m_min[index],
    precipitation: precipitation_probability_max[index],
    weatherCode: weather_code[index],
  }))
}

export async function fetchForecast(
  location: TrailLocation,
  signal: AbortSignal,
): Promise<ForecastDay[]> {
  const parameters = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'America/Los_Angeles',
    forecast_days: '5',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${parameters}`, { signal })

  if (!response.ok) {
    throw new Error(`Weather service returned HTTP ${response.status}.`)
  }

  return parseForecast(await response.json())
}

export function getWeatherDescription(code: number): string {
  return weatherDescriptions[code] ?? 'Variable conditions'
}

export function formatForecastDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T12:00:00Z`))
}
