export type Location = {
  name: string
  latitude: number
  longitude: number
}

export type Favorite = Location & {
  id: string
  created_at: string
}

export type GeoResult = Location & {
  id: number
  country?: string
  admin1?: string
}

export type HourlyData = {
  time: string[]
  soil_moisture_0_to_1cm: Array<number | null>
  soil_moisture_3_to_9cm: Array<number | null>
  soil_temperature_0cm: Array<number | null>
  precipitation: Array<number | null>
  temperature_2m: Array<number | null>
  relative_humidity_2m: Array<number | null>
  wind_speed_10m: Array<number | null>
}

export type DailyData = {
  time: string[]
  precipitation_sum: Array<number | null>
}

export type Conditions = {
  hourly: HourlyData
  daily: DailyData
}

export type ChartPoint = {
  date: string
  surface: number | null
  deep: number | null
  rain: number
}

export const cities: Location[] = [
  { name: 'Dakar', latitude: 14.7167, longitude: -17.4677 },
  { name: 'Thiès', latitude: 14.7886, longitude: -16.926 },
  { name: 'Saint-Louis', latitude: 16.0326, longitude: -16.4818 },
]
