import { useEffect, useMemo, useState, type FormEvent } from 'react'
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
  type TrailLocation,
} from './weather'
import {
  getCustomTrailLocationsStorage,
  readCustomTrailLocations,
  writeCustomTrailLocations,
} from './customTrailLocations'
import { getWeatherTripPlan, type WeatherTripPlan } from './weatherTripPlanner'
import './weather.css'

type ForecastState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; days: ForecastDay[] }

type LocationStorageFeedback = { kind: 'success' | 'error'; message: string }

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
      <ResponsiveContainer width="100%" height="100%">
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

type TripPlanState =
  | { status: 'idle' }
  | { status: 'loading'; contextKey: string }
  | { status: 'success'; contextKey: string; plan: WeatherTripPlan }
  | { status: 'error'; contextKey: string; message: string }

function TripPlanner({
  days,
  location,
}: {
  days: ForecastDay[]
  location: TrailLocation
}) {
  const [activity, setActivity] = useState('')
  const [planState, setPlanState] = useState<TripPlanState>({ status: 'idle' })
  const contextKey = JSON.stringify([
    location.id,
    activity.trim(),
    days.map((day) => [day.date, day.high, day.low, day.precipitation, day.weatherCode]),
  ])
  const visibleState = planState.status !== 'idle' && planState.contextKey === contextKey

  async function createPlan() {
    setPlanState({ status: 'loading', contextKey })
    try {
      const plan = await getWeatherTripPlan(days, activity, location)
      if (!plan) {
        setPlanState({
          status: 'error',
          contextKey,
          message: 'A trip plan could not be created from this forecast.',
        })
        return
      }
      setPlanState({ status: 'success', contextKey, plan })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown trip-planning error.'
      setPlanState({ status: 'error', contextKey, message })
    }
  }

  const selectedDay = planState.status === 'success' && visibleState
    ? planState.plan.bestDay
    : undefined

  return (
    <section className="trip-planner" aria-labelledby="trip-planner-heading">
      <div className="trip-planner-heading">
        <div>
          <p className="eyebrow">OPTIONAL AI · LOCAL-FIRST</p>
          <h2 id="trip-planner-heading">Plan your trip</h2>
        </div>
        <p>Get a relative best-day pick and a weather-aware packing list.</p>
      </div>
      <label htmlFor="trip-activity">What are you planning?</label>
      <textarea
        id="trip-activity"
        maxLength={300}
        onChange={(event) => setActivity(event.target.value)}
        placeholder="Day hike with a dog, rainy overnight trip, family outing…"
        rows={3}
        value={activity}
      />
      <button
        className="button button-primary"
        disabled={visibleState && planState.status === 'loading'}
        onClick={createPlan}
        type="button"
      >
        {visibleState && planState.status === 'loading' ? 'Planning…' : 'Build a trip plan'}
      </button>
      {visibleState && planState.status === 'loading' && (
        <p className="trip-planner-status" role="status">Building suggestions from this forecast…</p>
      )}
      {visibleState && planState.status === 'error' && (
        <p className="trip-planner-status trip-planner-error" role="alert">{planState.message}</p>
      )}
      {visibleState && planState.status === 'success' && (
        <div className="trip-plan-result" aria-live="polite">
          <p className="trip-plan-mode">
            {planState.plan.mode === 'browser-ai'
              ? 'Personalized with your browser’s on-device AI.'
              : 'Using built-in trip guidance. No AI model or network connection is needed.'}
          </p>
          <section aria-labelledby="best-day-heading">
            <h3 id="best-day-heading">Best relative forecast day</h3>
            <p className="trip-best-day">
              {selectedDay ? formatForecastDate(selectedDay.date) : ''}
              <span>{selectedDay ? getWeatherDescription(selectedDay.weatherCode) : ''}</span>
            </p>
            {selectedDay && (
              <p className="trip-best-day-detail">
                High {Math.round(selectedDay.high)}° · low {Math.round(selectedDay.low)}° ·
                {' '}{Math.round(selectedDay.precipitation)}% precipitation chance
              </p>
            )}
          </section>
          <section aria-labelledby="gear-suggestions-heading">
            <h3 id="gear-suggestions-heading">Suggested items</h3>
            <ul className="trip-gear-list">
              {planState.plan.gearSuggestions.map((suggestion) => (
                <li key={suggestion}>{suggestion}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="trip-notes-heading">
            <h3 id="trip-notes-heading">Planning notes</h3>
            <ul className="trip-notes-list">
              {planState.plan.planningNotes.map((note) => <li key={note}>{note}</li>)}
            </ul>
          </section>
        </div>
      )}
      <p className="trip-planner-disclaimer">
        The best-day pick compares only this forecast. It is not a safety assessment or a trail-condition report.
        Confirm current conditions and official alerts before you go.
      </p>
    </section>
  )
}

function ForecastResults({ days, location }: { days: ForecastDay[]; location: TrailLocation }) {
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
      <TripPlanner days={days} location={location} />
    </section>
  )
}

export default function HikingWeatherPage() {
  const [selectedTrailId, setSelectedTrailId] = useState(trailLocations[0].id)
  const [retryCount, setRetryCount] = useState(0)
  const [forecastState, setForecastState] = useState<ForecastState>({ status: 'loading' })
  const [initialLocationsRead] = useState(() => {
    const storageAccess = getCustomTrailLocationsStorage()
    return storageAccess.ok
      ? readCustomTrailLocations(storageAccess.storage)
      : { ok: false as const, message: storageAccess.message }
  })
  const [customLocations, setCustomLocations] = useState<TrailLocation[]>(
    () => initialLocationsRead.ok ? initialLocationsRead.locations : [],
  )
  const [locationStorageFeedback, setLocationStorageFeedback] = useState<LocationStorageFeedback | null>(
    () => initialLocationsRead.ok
      ? null
      : { kind: 'error', message: `Saved locations could not be loaded: ${initialLocationsRead.message}` },
  )
  const [locationName, setLocationName] = useState('')
  const [trailheadName, setTrailheadName] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [locationFormMessage, setLocationFormMessage] = useState('')
  const availableLocations = useMemo(
    () => [...trailLocations, ...customLocations],
    [customLocations],
  )
  const selectedTrail = availableLocations.find((trail) => trail.id === selectedTrailId) ?? trailLocations[0]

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

  function addCustomLocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsedLatitude = Number(latitude)
    const parsedLongitude = Number(longitude)
    if (
      !latitude.trim() ||
      !longitude.trim() ||
      !Number.isFinite(parsedLatitude) ||
      !Number.isFinite(parsedLongitude) ||
      parsedLatitude < -90 ||
      parsedLatitude > 90 ||
      parsedLongitude < -180 ||
      parsedLongitude > 180
    ) {
      setLocationFormMessage('Enter a latitude from -90 to 90 and a longitude from -180 to 180.')
      return
    }

    const cleanName = locationName.trim()
    const cleanTrailheadName = trailheadName.trim()
    const location: TrailLocation = {
      id: crypto.randomUUID(),
      name: cleanName || cleanTrailheadName ||
        `Custom location (${parsedLatitude.toFixed(4)}, ${parsedLongitude.toFixed(4)})`,
      region: `Coordinates: ${parsedLatitude}, ${parsedLongitude}`,
      latitude: parsedLatitude,
      longitude: parsedLongitude,
      ...(cleanTrailheadName ? { trailheadName: cleanTrailheadName } : {}),
    }
    const nextLocations = [...customLocations, location]
    setCustomLocations(nextLocations)
    setSelectedTrailId(location.id)
    const storageAccess = getCustomTrailLocationsStorage()
    const storageError = storageAccess.ok
      ? writeCustomTrailLocations(storageAccess.storage, nextLocations)
      : storageAccess.message
    setLocationStorageFeedback(storageError
      ? { kind: 'error', message: `Location added for this session but could not be saved: ${storageError}` }
      : { kind: 'success', message: 'Custom location saved on this device.' })
    setLocationName('')
    setTrailheadName('')
    setLatitude('')
    setLongitude('')
    setLocationFormMessage('')
  }

  return (
    <main className="page-shell weather-shell">
      <section className="weather-intro">
        <p className="eyebrow">NATE'S VAULT · FIELD CONDITIONS</p>
        <h1>Plan for the trail, not just the forecast.</h1>
        <p>
          Compare five-day forecasts for popular Pacific Northwest hikes or add a custom
          location with its coordinates. Forecast data comes from Open-Meteo and updates
          when you choose a location.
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
            {availableLocations.map((trail) => (
              <option key={trail.id} value={trail.id}>
                {trail.trailheadName && trail.trailheadName !== trail.name
                  ? `${trail.name} — ${trail.trailheadName}`
                  : trail.name}
              </option>
            ))}
          </select>
        </div>
        <p className="trail-region">{selectedTrail.region}</p>
        <form className="custom-location-form" onSubmit={addCustomLocation}>
          <h2>Add a custom location</h2>
          <div className="custom-location-fields">
            <label>
              Location name <span>(optional)</span>
              <input
                autoComplete="off"
                maxLength={80}
                onChange={(event) => setLocationName(event.target.value)}
                value={locationName}
              />
            </label>
            <label>
              Trailhead name <span>(optional)</span>
              <input
                autoComplete="off"
                maxLength={80}
                onChange={(event) => setTrailheadName(event.target.value)}
                value={trailheadName}
              />
            </label>
            <label>
              Latitude
              <input
                inputMode="decimal"
                max="90"
                min="-90"
                onChange={(event) => setLatitude(event.target.value)}
                required
                step="any"
                type="number"
                value={latitude}
              />
            </label>
            <label>
              Longitude
              <input
                inputMode="decimal"
                max="180"
                min="-180"
                onChange={(event) => setLongitude(event.target.value)}
                required
                step="any"
                type="number"
                value={longitude}
              />
            </label>
          </div>
          <button className="button button-quiet" type="submit">Add location</button>
          {locationFormMessage && <p className="location-form-message" role="alert">{locationFormMessage}</p>}
          {locationStorageFeedback && (
            <p
              className={`location-storage-message${locationStorageFeedback.kind === 'error' ? ' is-error' : ''}`}
              role={locationStorageFeedback.kind === 'error' ? 'alert' : 'status'}
            >
              {locationStorageFeedback.message}
            </p>
          )}
        </form>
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
      {forecastState.status === 'success' && (
        <ForecastResults days={forecastState.days} location={selectedTrail} />
      )}
    </main>
  )
}
