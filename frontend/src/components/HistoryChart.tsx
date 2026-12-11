import { AlertCircle, BarChart3, ChevronLeft, ChevronRight, LoaderCircle } from 'lucide-react'
import type { ChartPoint } from '../types'
import { displayDate, formatNumber } from '../utils/weather'

const COLORS = {
  surface: '#059669', // emerald-600
  deep: '#d97706', // amber-600
  rain: '#7dd3fc', // sky-300
  grid: '#f0eeeb',
  axis: '#d6d3d1', // stone-300
  label: '#a8a29e', // stone-400
}

function pathFor(
  points: ChartPoint[],
  series: 'surface' | 'deep',
  start: number,
  end: number,
  x: (index: number) => number,
  y: (value: number) => number,
) {
  const selected = points.flatMap((point, index) => {
    const value = point[series]
    return value !== null && index >= start && index <= end ? [{ index, value }] : []
  })
  return selected
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(point.index)} ${y(point.value)}`)
    .join(' ')
}

function Chart({
  points,
  selectedIndex,
  currentDate,
  onSelect,
}: {
  points: ChartPoint[]
  selectedIndex: number
  currentDate: string
  onSelect: (index: number) => void
}) {
  if (points.length === 0) {
    return (
      <div className="flex min-h-[120px] flex-1 items-center justify-center text-sm text-stone-500">
        La courbe apparaîtra dès réception des données météo.
      </div>
    )
  }

  const left = 36
  const right = 988
  const top = 14
  const bottom = 158
  const maxSoil = 0.4
  const maxRain = Math.max(10, ...points.map((point) => point.rain))
  const rainHeight = 36
  const todayIndex = Math.max(
    0,
    points.findLastIndex((point) => point.date <= currentDate),
  )
  const step = points.length === 1 ? 0 : (right - left) / (points.length - 1)
  const x = (index: number) => left + index * step
  const y = (value: number) => bottom - (Math.min(value, maxSoil) / maxSoil) * (bottom - top)
  const selected = Math.min(selectedIndex, points.length - 1)

  const series = [
    { key: 'surface' as const, color: COLORS.surface },
    { key: 'deep' as const, color: COLORS.deep },
  ]

  return (
    <div className="relative mt-3 min-h-0 flex-1">
      <svg
        className="block h-[clamp(150px,18vw,200px)] w-full overflow-visible"
        viewBox="0 0 1000 184"
        role="img"
        aria-label="Évolution de l’humidité du sol et de la pluie"
      >
        {/* Grille + axe Y */}
        {[0, 0.1, 0.2, 0.3, 0.4].map((value) => (
          <g key={value}>
            <line
              x1={left}
              y1={y(value)}
              x2={right}
              y2={y(value)}
              stroke={value === 0 ? COLORS.axis : COLORS.grid}
            />
            <text
              x="0"
              y={y(value) + 4}
              fill={COLORS.label}
              fontSize="11"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {value.toLocaleString('fr-FR', { minimumFractionDigits: 1 })}
            </text>
          </g>
        ))}

        {/* Guide du jour sélectionné */}
        <line
          x1={x(selected)}
          y1={top}
          x2={x(selected)}
          y2={bottom}
          stroke="#1c1917"
          strokeOpacity=".12"
          strokeWidth="1.5"
        />

        {/* Pluie + dates */}
        {points.map((point, index) => {
          const h = Math.min(rainHeight, (point.rain / maxRain) * rainHeight)
          return (
            <g key={point.date}>
              {point.rain > 0 && (
                <rect
                  x={x(index) - 6}
                  y={bottom - h}
                  width="12"
                  height={h}
                  rx="2"
                  fill={COLORS.rain}
                />
              )}
              <text
                x={x(index)}
                y="178"
                textAnchor="middle"
                fontSize="10.5"
                fill={index === selected ? '#1c1917' : COLORS.label}
                fontWeight={index === selected ? 600 : 400}
              >
                {displayDate(point.date)}
              </text>
            </g>
          )
        })}

        {/* Repère aujourd'hui */}
        {todayIndex > 0 && (
          <g>
            <line
              x1={x(todayIndex)}
              y1={top}
              x2={x(todayIndex)}
              y2={bottom}
              stroke={COLORS.axis}
              strokeDasharray="3 4"
            />
            <text
              x={x(todayIndex) + 4}
              y={top + 8}
              fontSize="10"
              fill={COLORS.label}
            >
              auj.
            </text>
          </g>
        )}

        {/* Courbes : historique plein, prévision en pointillés */}
        {series.map(({ key, color }) => (
          <g key={key}>
            {todayIndex > 0 && (
              <path
                d={pathFor(points, key, 0, todayIndex, x, y)}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {todayIndex < points.length - 1 && (
              <path
                d={pathFor(points, key, todayIndex, points.length - 1, x, y)}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeDasharray="5 5"
                strokeOpacity=".7"
              />
            )}
          </g>
        ))}

        {/* Points */}
        {points.map((point, index) =>
          series.map(({ key, color }) => {
            const value = point[key]
            if (value === null) return null
            const active = index === selected
            return (
              <circle
                key={`${point.date}-${key}`}
                cx={x(index)}
                cy={y(value)}
                r={active ? 4.5 : 2.5}
                fill={active ? 'white' : color}
                stroke={color}
                strokeWidth={active ? 2 : 0}
              />
            )
          }),
        )}

        {/* Zones cliquables par jour */}
        {points.map((point, index) => (
          <rect
            key={`${point.date}-hit`}
            x={x(index) - step / 2}
            y={top}
            width={Math.max(step, 24)}
            height={bottom - top + 26}
            fill="transparent"
            className="cursor-pointer"
            onClick={() => onSelect(index)}
          />
        ))}
      </svg>

      {/* Contrôle clavier / lecteur d'écran */}
      <input
        aria-label="Choisir le jour dans l’historique"
        className="sr-only"
        type="range"
        min="0"
        max={points.length - 1}
        value={selected}
        onChange={(event) => onSelect(Number(event.target.value))}
      />
    </div>
  )
}

function Legend({ color, label, bar }: { color: string; label: string; bar?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i
        className={bar ? 'h-2.5 w-2 rounded-[2px]' : 'h-0.5 w-3 rounded-full'}
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  )
}

export function HistoryChart({
  points,
  selectedIndex,
  currentDate,
  loading,
  error,
  onSelect,
  onRefresh,
  onStep,
}: {
  points: ChartPoint[]
  selectedIndex: number
  currentDate: string
  loading: boolean
  error: string
  onSelect: (index: number) => void
  onRefresh: () => void
  onStep: (direction: -1 | 1) => void
}) {
  const currentPoint = points[selectedIndex]
  const atStart = selectedIndex <= 0
  const atEnd = selectedIndex >= points.length - 1

  return (
    <section
      className="mt-3 flex min-h-[370px] flex-col rounded-xl border border-stone-200 bg-white p-4 sm:p-5"
      aria-label="Historique du sol"
    >
      {/* En-tête */}
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            <BarChart3 size={16} className="text-emerald-600/80" />
            Évolution sur 10 jours
          </h2>
          <p className="mt-0.5 text-xs text-stone-500">Prévision en pointillés</p>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600">
          <Legend color={COLORS.surface} label="Surface" />
          <Legend color={COLORS.deep} label="3–9 cm" />
          <Legend color={COLORS.rain} label="Pluie" bar />
        </div>
      </header>

      {error ? (
        <div className="flex min-h-[120px] flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-stone-600">
          <span className="flex items-center gap-1.5">
            <AlertCircle size={16} className="text-amber-600/80" />
            Données indisponibles : {error}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            className="rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-700 hover:bg-stone-50"
          >
            Réessayer
          </button>
        </div>
      ) : loading && points.length === 0 ? (
        <div className="flex min-h-[120px] flex-1 items-center justify-center gap-2 text-sm text-stone-500">
          <LoaderCircle size={16} className="animate-spin" />
          Connexion à Open Sénégal…
        </div>
      ) : (
        <Chart
          points={points}
          selectedIndex={selectedIndex}
          currentDate={currentDate}
          onSelect={onSelect}
        />
      )}

      {/* Navigation + lecture du jour sélectionné */}
      {currentPoint && (
        <div className="mt-3 flex items-center gap-3 border-t border-stone-100 pt-3">
          <button
            type="button"
            aria-label="Jour précédent"
            onClick={() => onStep(-1)}
            disabled={atStart}
            className="grid size-7 shrink-0 place-items-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-center gap-x-4 gap-y-0.5 text-xs tabular-nums text-stone-600">
            <span className="font-semibold text-stone-900">{displayDate(currentPoint.date)}</span>
            <span>
              <span style={{ color: COLORS.surface }}>●</span> {formatNumber(currentPoint.surface)}
            </span>
            <span>
              <span style={{ color: COLORS.deep }}>●</span> {formatNumber(currentPoint.deep)}
            </span>
            <span>{formatNumber(currentPoint.rain, 0)} mm</span>
          </div>

          <button
            type="button"
            aria-label="Jour suivant"
            onClick={() => onStep(1)}
            disabled={atEnd}
            className="grid size-7 shrink-0 place-items-center rounded-md border border-stone-200 text-stone-600 hover:bg-stone-50 disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <p className="mt-2 text-center text-[11px] text-stone-400">
        Estimations issues de modèles météo, pas des mesures sur le terrain.
      </p>
    </section>
  )
}