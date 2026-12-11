import { useEffect, useState } from 'react'
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  fetchForecast,
  formatForecastDate,
  getWeatherDescription,
  trailLocations,
  type ForecastDay,
} from './weather'

type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; days: ForecastDay[] }

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unknown network error.'
}

function ForecastChart({ days }: { days: ForecastDay[] }) {
  const chartData = days.map((day) => ({
    ...day,
    label: formatForecastDate(day.date),
  }))

  return (
    <figure
      className="forecast-chart"
      role="img"
      aria-label="Five-day chart of high and low temperatures and precipitation chance"
    >
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 12, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#2b313c" strokeDasharray="3 3" />
          <XAxis dataKey="label" stroke="#9aa3b2" tickLine={false} axisLine={false} />
          <YAxis
            yAxisId="temperature"
            stroke="#9aa3b2"
            tickLine={false}
            axisLine={false}
            unit="°"
            width={38}
          />
          <YAxis
            yAxisId="precipitation"
            orientation="right"
            domain={[0, 100]}
            stroke="#9aa3b2"
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => `${value}%`}
            width={42}
          />
          <Tooltip
            contentStyle={{ background: '#181c23', border: '1px solid #2b313c', borderRadius: 8 }}
            labelStyle={{ color: '#e6e9ef' }}
          />
          <Legend />
          <Bar
            yAxisId="precipitation"
            dataKey="precipitation"
            name="Precipitation chance"
            fill="#7bb9e8"
            fillOpacity={0.45}
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="temperature"
            type="monotone"
            dataKey="high"
            name="High"
            stroke="#c3f36b"
            strokeWidth={3}
            dot={{ r: 4 }}
          />
          <Line
            yAxisId="temperature"
            type="monotone"
            dataKey="low"
            name="Low"
            stroke="#86c8f2"
            strokeWidth={2}
            dot={{ r: 3 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </figure>
  )
}

function ForecastResults({ days }: { days: ForecastDay[] }) {
  return (
    <section className="forecast-results" aria-labelledby="forecast-heading">
      <div className="forecast-heading">
        <div>
          <p className="eyebrow">FIVE-DAY OUTLOOK</p>
          <h2 id="forecast-heading">Trail-area forecast</h2>
        </div>
        <p>Daily highs, lows, and precipitation chance</p>
      </div>
      <ForecastChart days={days} />
      <div className="forecast-days">
        {days.map((day) => (
          <article className="forecast-day" key={day.date}>
            <h3>{formatForecastDate(day.date)}</h3>
            <p className="forecast-condition">{getWeatherDescription(day.weatherCode)}</p>
            <p className="forecast-temperature">
              <span>{Math.round(day.high)}°</span>
              <span aria-label="low">{Math.round(day.low)}°</span>
            </p>
            <p className="forecast-precipitation">{Math.round(day.precipitation)}% precipitation</p>
          </article>
        ))}
      </div>
      <p className="weather-disclaimer">
        Forecasts describe nearby reference points, not exact trail conditions. Mountain weather can change quickly.
      </p>
    </section>
  )
}

export default function HikingWeatherPage() {
  const [selectedTrailId, setSelectedTrailId] = useState(trailLocations[0].id)
  const [retryCount, setRetryCount] = useState(0)
  const [forecastState, setForecastState] = useState<ForecastState>({ status: 'loading' })
  const selectedTrail = trailLocations.find((trail) => trail.id === selectedTrailId) ?? trailLocations[0]

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    setForecastState({ status: 'loading' })

    fetchForecast(selectedTrail, controller.signal)
      .then((days) => {
        if (active) setForecastState({ status: 'success', days })
      })
      .catch((error: unknown) => {
        if (active) setForecastState({ status: 'error', message: getErrorMessage(error) })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [selectedTrail, retryCount])

  function retryForecast() {
    setRetryCount((count) => count + 1)
  }

  return (
    <main className="page-shell weather-shell">
      <section className="weather-intro">
        <p className="eyebrow">NATE'S VAULT · FIELD CONDITIONS</p>
        <h1>Plan for the trail, not just the forecast.</h1>
        <p>
          Compare the next five days around popular Pacific Northwest hikes.
          Forecast data comes from Open-Meteo and updates when you choose a trail.
        </p>
      </section>

      <section className="weather-controls" aria-label="Forecast location">
        <div>
          <label htmlFor="trail-location">Choose a trail area</label>
          <select
            id="trail-location"
            value={selectedTrailId}
            onChange={(event) => setSelectedTrailId(event.target.value)}
          >
            {trailLocations.map((trail) => (
              <option key={trail.id} value={trail.id}>{trail.name}</option>
            ))}
          </select>
        </div>
        <p className="trail-region">{selectedTrail.region}</p>
      </section>

      {forecastState.status === 'loading' && (
        <div className="weather-message" role="status" aria-live="polite">
          Loading the latest trail-area forecast…
        </div>
      )}
      {forecastState.status === 'error' && (
        <div className="weather-message weather-error" role="alert">
          <p>Forecast unavailable: {forecastState.message}</p>
          <button className="button button-quiet" onClick={retryForecast} type="button">
            Try again
          </button>
        </div>
      )}
      {forecastState.status === 'success' && <ForecastResults days={forecastState.days} />}
    </main>
  )
}
