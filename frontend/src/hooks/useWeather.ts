import { useEffect, useState } from 'react'
import { requestJson } from '../services/api'
import type { Conditions, Location } from '../types'

type WeatherState = {
  key: string
  data: Conditions | null
  error: string
}

export function useWeather(location: Location, refresh: number) {
  const key = `${location.latitude}:${location.longitude}:${refresh}`
  const [state, setState] = useState<WeatherState>({
    key: '',
    data: null,
    error: '',
  })

  useEffect(() => {
    const controller = new AbortController()
    requestJson<Conditions>(
      `/weather/conditions?latitude=${location.latitude}&longitude=${location.longitude}&forecast_days=3`,
      { signal: controller.signal },
    )
      .then((data) => setState({ key, data, error: '' }))
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setState({
          key,
          data: null,
          error:
            error instanceof Error
              ? error.message
              : 'Impossible de charger les données météo.',
        })
      })
    return () => controller.abort()
  }, [key, location.latitude, location.longitude])

  const current = state.key === key
  return {
    weather: current ? state.data : null,
    error: current ? state.error : '',
    loading: !current,
  }
}
