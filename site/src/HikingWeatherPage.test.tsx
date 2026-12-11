import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import HikingWeatherPage from './HikingWeatherPage'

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
})
