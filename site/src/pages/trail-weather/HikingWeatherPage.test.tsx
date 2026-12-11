import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HikingWeatherPage from './HikingWeatherPage'
import { customTrailLocationsStorageKey } from './customTrailLocations'

const forecastPayload = {
  daily: {
    time: ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'],
    temperature_2m_max: [48, 47, 45, 50, 52],
    temperature_2m_min: [36, 35, 33, 39, 40],
    precipitation_probability_max: [20, 40, 80, 10, 0],
    weather_code: [0, 61, 95, 3, 1],
  },
}

function installFetch(...responses: unknown[]) {
  const fetchMock = vi.fn()
  for (const response of responses) {
    fetchMock.mockImplementationOnce(() => {
      if (response instanceof Error) return Promise.reject(response)
      return Promise.resolve(response)
    })
  }
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function successfulResponse(payload: unknown = forecastPayload) {
  return {
    ok: true,
    json: async () => payload,
  }
}

describe('HikingWeatherPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    window.localStorage.removeItem(customTrailLocationsStorageKey)
  })

  it('loads the selected trail forecast and renders a visual outlook', async () => {
    const fetchMock = installFetch(successfulResponse())

    render(<HikingWeatherPage />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading the latest trail-area forecast')
    expect(await screen.findByRole('heading', { name: 'Trail-area forecast' })).toBeInTheDocument()
    expect(screen.getByText('Clear sky')).toBeInTheDocument()
    expect(screen.getByText('Rain')).toBeInTheDocument()
    expect(screen.getByRole('img', {
      name: 'Five-day chart of high and low temperatures and precipitation chance',
    })).toBeInTheDocument()

    const requestUrl = String(fetchMock.mock.calls[0][0])
    expect(requestUrl).toContain('latitude=47.4339')
    expect(requestUrl).toContain('forecast_days=5')
    expect(requestUrl).toContain('temperature_unit=fahrenheit')
  })

  it('loads a new forecast when a different trail area is selected', async () => {
    const fetchMock = installFetch(successfulResponse(), successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText('Choose a trail area'), { target: { value: 'mount-si' } })

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(String(fetchMock.mock.calls[1][0])).toContain('latitude=47.4866')
  })

  it('adds and saves a custom location with optional names, then loads its forecast', async () => {
    const fetchMock = installFetch(successfulResponse(), successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText(/Location name/), { target: { value: 'Alpine Lakes' } })
    fireEvent.change(screen.getByLabelText(/Trailhead name/), { target: { value: 'Snow Lake Trailhead' } })
    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '47.445' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-121.567' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add location' }))

    expect(await screen.findByRole('option', { name: 'Alpine Lakes — Snow Lake Trailhead' })).toBeInTheDocument()
    expect(await screen.findByText('Custom location saved on this device.')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(String(fetchMock.mock.calls[1][0])).toContain('latitude=47.445')
    expect(String(fetchMock.mock.calls[1][0])).toContain('longitude=-121.567')
    expect(JSON.parse(window.localStorage.getItem(customTrailLocationsStorageKey) ?? '[]')).toMatchObject([
      {
        name: 'Alpine Lakes',
        trailheadName: 'Snow Lake Trailhead',
        latitude: 47.445,
        longitude: -121.567,
      },
    ])
  })

  it('uses coordinates as a label when optional location names are omitted', async () => {
    installFetch(successfulResponse(), successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '47.445' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-121.567' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add location' }))

    expect(await screen.findByRole('option', {
      name: 'Custom location (47.4450, -121.5670)',
    })).toBeInTheDocument()
  })

  it('loads saved custom locations on startup', async () => {
    window.localStorage.setItem(customTrailLocationsStorageKey, JSON.stringify([{
      id: 'custom-snow-lake',
      name: 'Alpine Lakes',
      trailheadName: 'Snow Lake Trailhead',
      region: 'Coordinates: 47.445, -121.567',
      latitude: 47.445,
      longitude: -121.567,
    }]))
    installFetch(successfulResponse())

    render(<HikingWeatherPage />)

    expect(await screen.findByRole('option', { name: 'Alpine Lakes — Snow Lake Trailhead' })).toBeInTheDocument()
    expect(screen.getByText('North Bend, Washington')).toBeInTheDocument()
  })

  it('keeps custom locations usable for the session when local storage access is blocked', async () => {
    const fetchMock = installFetch(successfulResponse(), successfulResponse())
    const storageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage')
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get: () => { throw new Error('Storage access blocked') },
    })

    try {
      render(<HikingWeatherPage />)
      await screen.findByRole('heading', { name: 'Trail-area forecast' })

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Saved locations could not be loaded: Storage access blocked',
      )
      fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '47.445' } })
      fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-121.567' } })
      fireEvent.click(screen.getByRole('button', { name: 'Add location' }))

      expect(await screen.findByRole('option', {
        name: 'Custom location (47.4450, -121.5670)',
      })).toBeInTheDocument()
      expect(screen.getByText(
        'Location added for this session but could not be saved: Storage access blocked',
      )).toBeInTheDocument()
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    } finally {
      if (storageDescriptor) Object.defineProperty(window, 'localStorage', storageDescriptor)
    }
  })

  it('rejects custom coordinates outside latitude and longitude ranges', async () => {
    const fetchMock = installFetch(successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '91' } })
    fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '-121' } })
    fireEvent.submit(screen.getByRole('button', { name: 'Add location' }).closest('form')!)

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Enter a latitude from -90 to 90 and a longitude from -180 to 180.',
    )
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(window.localStorage.getItem(customTrailLocationsStorageKey)).toBeNull()
  })

  it('shows API failures and retries when requested', async () => {
    const fetchMock = installFetch(
      { ok: false, status: 503 },
      successfulResponse(),
    )
    render(<HikingWeatherPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Weather service returned HTTP 503')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Trail-area forecast' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows an explicit message when the forecast response is invalid', async () => {
    installFetch(successfulResponse({ daily: null }))
    render(<HikingWeatherPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The weather service returned an unexpected forecast.',
    )
  })

  it('reports non-Error network failures without hiding the failure', async () => {
    const fetchMock = vi.fn().mockRejectedValueOnce('network unavailable')
    vi.stubGlobal('fetch', fetchMock)
    render(<HikingWeatherPage />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Unknown network error.')
  })

  it('builds a deterministic trip plan with a relative best day and weather gear', async () => {
    vi.stubGlobal('LanguageModel', undefined)
    installFetch(successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText('What are you planning?'), {
      target: { value: 'Overnight hike with a dog' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Build a trip plan' }))

    expect(await screen.findByText(/Using built-in trip guidance/)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Best relative forecast day' })).toBeInTheDocument()
    expect(screen.getByText('Waterproof rain shell')).toBeInTheDocument()
    expect(screen.getByText('Leash and waste bags')).toBeInTheDocument()
    expect(screen.getByText('Tent and sleeping system')).toBeInTheDocument()
    expect(screen.getByText(/not a safety assessment or a trail-condition report/)).toBeInTheDocument()
  })

  it('adds on-device AI trip advice without changing the deterministic best day', async () => {
    const prompt = vi.fn().mockResolvedValue(JSON.stringify({
      gearSuggestions: ['Water filter'],
      planningNotes: ['Check the overnight low before departure.'],
    }))
    const destroy = vi.fn()
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({ prompt, destroy }),
    })
    installFetch(successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.change(screen.getByLabelText('What are you planning?'), {
      target: { value: 'Overnight hiking trip' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Build a trip plan' }))

    expect(await screen.findByText(/Personalized with your browser’s on-device AI/)).toBeInTheDocument()
    expect(screen.getByText('Water filter')).toBeInTheDocument()
    expect(screen.getByText('Check the overnight low before departure.')).toBeInTheDocument()
    expect(prompt).toHaveBeenCalledOnce()
    expect(prompt.mock.calls[0][0]).toContain('Rattlesnake Ledge')
    expect(destroy).toHaveBeenCalledOnce()
  })

  it('falls back to the built-in trip plan if the on-device model fails', async () => {
    vi.stubGlobal('LanguageModel', {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockRejectedValue(new Error('model unavailable')),
    })
    installFetch(successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    fireEvent.click(screen.getByRole('button', { name: 'Build a trip plan' }))

    expect(await screen.findByText(/Using built-in trip guidance/)).toBeInTheDocument()
    expect(screen.getByText('Navigation and an offline map')).toBeInTheDocument()
  })

  it('hides an old trip plan when the activity changes', async () => {
    vi.stubGlobal('LanguageModel', undefined)
    installFetch(successfulResponse())
    render(<HikingWeatherPage />)
    await screen.findByRole('heading', { name: 'Trail-area forecast' })

    const activityInput = screen.getByLabelText('What are you planning?')
    fireEvent.change(activityInput, { target: { value: 'Overnight hike' } })
    fireEvent.click(screen.getByRole('button', { name: 'Build a trip plan' }))
    expect(await screen.findByText(/Using built-in trip guidance/)).toBeInTheDocument()

    fireEvent.change(activityInput, { target: { value: 'Easy day walk' } })
    expect(screen.queryByText(/Using built-in trip guidance/)).not.toBeInTheDocument()
  })
})
