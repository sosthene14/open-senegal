import type { ChartPoint, Conditions } from '../types'

export function currentValue(
  values: Array<number | null>,
  times: string[],
  now: number,
): number | null {
  for (let index = Math.min(values.length, times.length) - 1; index >= 0; index -= 1) {
    const value = values[index]
    if (
      value !== null &&
      value !== undefined &&
      new Date(times[index]).getTime() <= now
    ) {
      return value
    }
  }
  return values.find((value) => value !== null && value !== undefined) ?? null
}

export function buildChartPoints(weather: Conditions): ChartPoint[] {
  const pointsByDate = new Map<string, ChartPoint>()

  weather.hourly.time.forEach((time, index) => {
    const date = time.slice(0, 10)
    const point = pointsByDate.get(date) ?? {
      date,
      surface: null,
      deep: null,
      rain: 0,
    }
    point.rain += weather.hourly.precipitation[index] ?? 0
    if (time.includes('T12:')) {
      point.surface = weather.hourly.soil_moisture_0_to_1cm[index] ?? null
      point.deep = weather.hourly.soil_moisture_3_to_9cm[index] ?? null
    }
    pointsByDate.set(date, point)
  })

  return Array.from(pointsByDate.values()).slice(-10)
}

export function moistureStatus(value: number | null) {
  if (value === null) return { label: 'Données indisponibles', color: 'bg-stone-400' }
  if (value < 0.12) return { label: 'Sol sec', color: 'bg-amber-500' }
  if (value < 0.3) return { label: 'Sol humide', color: 'bg-green-500' }
  return { label: 'Sol saturé', color: 'bg-cyan-500' }
}

export function formatNumber(value: number | null, digits = 2) {
  return value === null
    ? '—'
    : value.toLocaleString('fr-FR', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      })
}

export function displayDate(date: string) {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}`
}

export function getRainfallLastSevenDays(
  weather: Conditions,
  startDate: string,
  endDate: string,
) {
  return weather.daily.time.reduce((total, date, index) => {
    return date >= startDate && date <= endDate
      ? total + (weather.daily.precipitation_sum[index] ?? 0)
      : total
  }, 0)
}
