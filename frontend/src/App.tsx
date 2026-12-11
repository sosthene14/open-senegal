import { useEffect, useMemo, useState } from 'react'
import { Leaf } from 'lucide-react'
import { AppHeader } from './components/AppHeader'
import { HistoryChart } from './components/HistoryChart'
import { MapPanel } from './components/MapPanel'
import { SoilStatusCard } from './components/SoilStatusCard'
import { useWeather } from './hooks/useWeather'
import backgroundImage from './assets/bg.png'
import { cities } from './types'
import type { Location } from './types'
import {
  buildChartPoints,
  currentValue,
  getRainfallLastSevenDays,
} from './utils/weather'

function App() {
  const [location, setLocation] = useState<Location>(cities[1])
  const [refresh, setRefresh] = useState(0)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const [soilViewFullscreen, setSoilViewFullscreen] = useState(false)
  const [now] = useState(() => Date.now())
  const currentDate = new Date(now).toISOString().slice(0, 10)
  const sevenDaysAgo = new Date(now - 6 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10)
  const { weather, error, loading } = useWeather(location, refresh)

  useEffect(() => {
    if (!soilViewFullscreen) return

    const bodyOverflow = document.body.style.overflow
    const rootStyle = document.documentElement.style
    const documentOverflow = rootStyle.overflow
    const scrollbarGutter = rootStyle.scrollbarGutter
    const exitOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSoilViewFullscreen(false)
    }

    document.body.style.overflow = 'hidden'
    rootStyle.overflow = 'hidden'
    rootStyle.scrollbarGutter = 'auto'
    window.addEventListener('keydown', exitOnEscape)
    return () => {
      document.body.style.overflow = bodyOverflow
      rootStyle.overflow = documentOverflow
      rootStyle.scrollbarGutter = scrollbarGutter
      window.removeEventListener('keydown', exitOnEscape)
    }
  }, [soilViewFullscreen])

  const chartPoints = useMemo(
    () => (weather ? buildChartPoints(weather) : []),
    [weather],
  )
  const currentChartIndex = Math.max(
    0,
    chartPoints.findLastIndex((point) => point.date <= currentDate),
  )
  const activeChartIndex = selectedIndex ?? currentChartIndex

  const moisture = weather
    ? currentValue(
        weather.hourly.soil_moisture_0_to_1cm,
        weather.hourly.time,
        now,
      )
    : null
  const deeperMoisture = weather
    ? currentValue(
        weather.hourly.soil_moisture_3_to_9cm,
        weather.hourly.time,
        now,
      )
    : null
  const soilTemperature = weather
    ? currentValue(weather.hourly.soil_temperature_0cm, weather.hourly.time, now)
    : null
  const rainfall = weather
    ? getRainfallLastSevenDays(weather, sevenDaysAgo, currentDate)
    : null
  const airTemperature = weather
    ? currentValue(weather.hourly.temperature_2m, weather.hourly.time, now)
    : null
  const humidity = weather
    ? currentValue(weather.hourly.relative_humidity_2m, weather.hourly.time, now)
    : null
  const wind = weather
    ? currentValue(weather.hourly.wind_speed_10m, weather.hourly.time, now)
    : null

  const selectLocation = (nextLocation: Location) => {
    setLocation(nextLocation)
    setSelectedIndex(null)
  }

  return (
    <main
      className="min-h-screen min-w-[320px] bg-fixed bg-cover bg-center bg-no-repeat p-[10px] font-sans text-green-950 max-[900px]:p-[14px] max-[700px]:p-[9px] min-[901px]:px-4"
      style={{ backgroundImage: `url("${backgroundImage}")` }}
    >
      <div
        className={`mx-auto flex min-h-[calc(100dvh-20px)] w-full max-w-[1160px] flex-col rounded-md border border-white/90 bg-white/80 px-[18px] pb-3 max-[900px]:min-h-[calc(100vh-28px)] max-[900px]:px-[13px] max-[900px]:pb-[10px] max-[700px]:min-h-[calc(100vh-18px)] max-[700px]:rounded-[18px] max-[700px]:px-[10px] max-[700px]:pb-2 min-[901px]:px-4 min-[901px]:pb-2 ${
          soilViewFullscreen ? '' : 'backdrop-blur-xl'
        }`}
      >
        <AppHeader location={location} onSelect={selectLocation} />

        <section
          className={`grid grid-cols-1 gap-3 min-[901px]:flex-none min-[901px]:grid-cols-[minmax(0,1.55fr)_minmax(360px,.95fr)] ${
            soilViewFullscreen
              ? 'fixed inset-0 z-[1000] h-dvh w-full grid-cols-1 gap-2 overflow-y-auto overscroll-contain bg-white p-2 pb-4 min-[901px]:grid-cols-[minmax(0,1.55fr)_minmax(360px,.95fr)] min-[901px]:grid-rows-1 min-[901px]:gap-3 min-[901px]:overflow-hidden min-[901px]:p-3'
              : ''
          }`}
          aria-label="État du sol"
        >
          <MapPanel
            location={location}
            onSelect={selectLocation}
            isFullscreen={soilViewFullscreen}
            onFullscreenChange={setSoilViewFullscreen}
          />
          <SoilStatusCard
            locationName={location.name}
            moisture={moisture}
            deeperMoisture={deeperMoisture}
            soilTemperature={soilTemperature}
            rainfall={rainfall}
            airTemperature={airTemperature}
            humidity={humidity}
            wind={wind}
            loading={loading}
            showGuide={soilViewFullscreen}
            onRefresh={() => setRefresh((value) => value + 1)}
          />
        </section>

        <HistoryChart
          points={chartPoints}
          selectedIndex={Math.min(activeChartIndex, Math.max(chartPoints.length - 1, 0))}
          currentDate={currentDate}
          loading={loading}
          error={error}
          onSelect={setSelectedIndex}
          onRefresh={() => setRefresh((value) => value + 1)}
          onStep={(direction) => {
            setSelectedIndex((index) =>
              Math.max(
                0,
                Math.min(
                  chartPoints.length - 1,
                  (index ?? currentChartIndex) + direction,
                ),
              ),
            )
          }}
        />

        <footer className="flex shrink-0 justify-between gap-4 px-[5px] pt-[13px] pb-px text-[10px] text-stone-600 max-[700px]:flex-col max-[700px]:gap-1 min-[901px]:pt-[7px]">
          <span className="inline-flex items-center gap-1.5">
            <Leaf size={14} className="text-green-700" />
            Des données pour mieux comprendre nos sols.
          </span>
          <span>Source : Open-Meteo · SoilGrids</span>
        </footer>
      </div>
    </main>
  )
}

export default App
