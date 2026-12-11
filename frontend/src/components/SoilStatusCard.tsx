import {
  CloudRain,
  Droplets,
  Info,
  MapPin,
  RefreshCw,
  Sprout,
  Thermometer,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { formatNumber, moistureStatus } from '../utils/weather'

// Échelle affichée (m³/m³). Aligner ces seuils sur ceux de moistureStatus().
const SCALE_MAX = 0.45
const ZONES = [
  { label: 'Sec', to: 0.15, className: 'bg-amber-300' },
  { label: 'Humide', to: 0.3, className: 'bg-emerald-400' },
  { label: 'Saturé', to: SCALE_MAX, className: 'bg-sky-400' },
]

function Reading({
  icon: Icon,
  label,
  value,
  unit,
  color = 'text-stone-400',
}: {
  icon: LucideIcon
  label: string
  value: string
  unit?: string
  color?: string
}) {
  return (
    <div className="min-w-0 py-2.5">
      <dt className="flex items-center gap-1.5 text-xs text-stone-500">
        <Icon size={16} strokeWidth={2} className={`shrink-0 ${color}`} />
        <span className="truncate">{label}</span>
      </dt>
      <dd className="mt-0.5 text-base font-medium tabular-nums text-stone-900">
        {value}
        {unit && <span className="ml-0.5 text-xs font-normal text-stone-500">{unit}</span>}
      </dd>
    </div>
  )
}

export function SoilStatusCard({
  locationName,
  moisture,
  deeperMoisture,
  soilTemperature,
  rainfall,
  airTemperature,
  humidity,
  wind,
  loading,
  showGuide,
  onRefresh,
}: {
  locationName: string
  moisture: number | null
  deeperMoisture: number | null
  soilTemperature: number | null
  rainfall: number | null
  airTemperature: number | null
  humidity: number | null
  wind: number | null
  loading: boolean
  showGuide: boolean
  onRefresh: () => void
}) {
  const status = moistureStatus(moisture)
  const position =
    moisture === null ? null : Math.max(0, Math.min(1, moisture / SCALE_MAX)) * 100
  const ratio =
    moisture === null ? 0 : Math.max(0, Math.min(1, moisture / SCALE_MAX))
  const circumference = 2 * Math.PI * 38
  const gaugeColor =
    moisture === null
      ? '#a8a29e'
      : moisture < 0.12
        ? '#f59e0b'
        : moisture < 0.3
          ? '#10b981'
          : '#38bdf8'
  const guidance =
    moisture === null
      ? 'Les données ne sont pas disponibles pour ce point. Vous pouvez actualiser ou choisir une autre zone.'
      : moisture < 0.12
        ? 'La valeur est basse selon notre repère. Comparez-la à la pluie récente et à la profondeur 3–9 cm.'
        : moisture < 0.3
          ? 'La valeur se situe dans la plage intermédiaire de notre repère. Comparez surface et profondeur pour voir si elles évoluent ensemble.'
          : 'La valeur est élevée selon notre repère. Cela ne signifie pas que toute la parcelle est saturée.'

  const depthGuidance =
    moisture !== null && deeperMoisture !== null
      ? Math.abs(deeperMoisture - moisture) < 0.01
        ? 'Surface et profondeur ont des valeurs proches.'
        : deeperMoisture > moisture
          ? 'La couche 3–9 cm est plus humide que la surface.'
          : 'La surface est plus humide que la couche 3–9 cm.'
      : 'Comparez les deux profondeurs lorsque les valeurs sont disponibles.'

  const air = [
    airTemperature !== null && `Air ${formatNumber(airTemperature, 0)} °C`,
    humidity !== null && `HR ${formatNumber(humidity, 0)} %`,
    wind !== null && `Vent ${formatNumber(wind, 0)} km/h`,
  ].filter(Boolean)

  return (
    <section className="flex h-full flex-col rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
      {/* En-tête */}
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs text-stone-500">
            <MapPin size={14} className="shrink-0 text-emerald-600/80" />
            Parcelle
          </p>
          <h1 className="truncate text-lg font-semibold text-stone-900">{locationName}</h1>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Actualiser les données"
          className="inline-flex cursor-pointer shrink-0 items-center gap-1.5 rounded-md border border-stone-200 px-2.5 py-1.5 text-xs text-stone-600 hover:bg-stone-50 disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Mise à jour…' : 'Actualiser'}
        </button>
      </header>

      {/* Lecture principale */}
      <div
        className={`mt-4 ${
          showGuide ? 'flex flex-1 flex-col justify-center' : ''
        }`}
      >
        <div
          className={`min-w-0 ${
            showGuide ? 'flex flex-col items-center gap-4 text-center' : ''
          }`}
        >
          <div
            className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 ${
              showGuide ? 'flex-col items-center' : 'justify-between'
            }`}
          >
            <p className="text-xs text-stone-500">Humidité du sol, surface</p>
            <p className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
              <span className={`size-1.5 rounded-[2px] ${status.color}`} />
              {status.label}
            </p>
          </div>
          {showGuide ? (
            <svg
              viewBox="0 0 100 100"
              role="img"
              aria-label={`Humidité du sol : ${formatNumber(moisture)} mètre cube par mètre cube, sur une échelle visuelle de 0 à ${formatNumber(SCALE_MAX)}.`}
              className="w-[min(62vw,240px)] max-w-full"
            >
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke="#e7e5e4"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r="38"
                fill="none"
                stroke={gaugeColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - ratio)}
                transform="rotate(-90 50 50)"
                className="transition-[stroke-dashoffset] duration-500"
              />
              <text
                x="50"
                y="47"
                textAnchor="middle"
                className="fill-stone-900 text-[15px] font-semibold tabular-nums"
              >
                {formatNumber(moisture)}
              </text>
              <text
                x="50"
                y="60"
                textAnchor="middle"
                className="fill-stone-500 text-[6px]"
              >
                m³/m³ · max 0,45
              </text>
            </svg>
          ) : (
            <>
              <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-stone-900 sm:text-4xl">
                {formatNumber(moisture)}
                <span className="ml-1 text-xs font-normal text-stone-500 sm:text-sm">m³/m³</span>
              </p>

              <div
                className="mt-3 w-full"
                role="meter"
                aria-label="Humidité du sol"
                aria-valuemin={0}
                aria-valuemax={SCALE_MAX}
                aria-valuenow={moisture ?? undefined}
              >
                <div className="relative">
                  <div className="flex h-2 gap-0.5 overflow-hidden rounded-sm">
                    {ZONES.map((zone, i) => {
                      const from = i === 0 ? 0 : ZONES[i - 1].to
                      return (
                        <div
                          key={zone.label}
                          className={`${zone.className} opacity-70`}
                          style={{ width: `${((zone.to - from) / SCALE_MAX) * 100}%` }}
                        />
                      )
                    })}
                  </div>
                  {position !== null && (
                    <div
                      className="absolute -top-1 h-4 w-[3px] -translate-x-1/2 rounded-full bg-stone-900 ring-2 ring-white transition-[left] duration-500"
                      style={{ left: `${position}%` }}
                    />
                  )}
                </div>
                <div className="mt-1.5 flex text-[10px] text-stone-500 sm:text-[11px]">
                  {ZONES.map((zone, i) => {
                    const from = i === 0 ? 0 : ZONES[i - 1].to
                    return (
                      <span
                        key={zone.label}
                        style={{ width: `${((zone.to - from) / SCALE_MAX) * 100}%` }}
                      >
                        {zone.label}
                      </span>
                    )
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {showGuide && (
        <section
          className="mt-5 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 sm:p-4"
          aria-label="Guide de lecture"
        >
          <div className="flex items-start gap-2">
            <Info size={16} className="mt-0.5 shrink-0 text-emerald-700" />
            <div>
              <h2 className="text-sm font-semibold text-stone-900">Comment lire ces données</h2>
              <p className="mt-1 text-xs leading-relaxed text-stone-700">{guidance}</p>
            </div>
          </div>
          <div className="mt-3 grid gap-2 border-t border-emerald-100 pt-3 sm:grid-cols-2">
            <p className="text-xs leading-relaxed text-stone-600">
              <span className="font-medium text-stone-800">Profondeur :</span>{' '}
              0–1 cm réagit vite aux conditions météo ; 3–9 cm aide à comparer une couche plus profonde.
              {` ${depthGuidance}`}
            </p>
            <p className="text-xs leading-relaxed text-stone-600">
              <span className="font-medium text-stone-800">Carte :</span>{' '}
              cliquez pour choisir un point. Les couches Argile, Sable, pH et Carbone décrivent le sol à
              0–5 cm ; elles ne représentent pas son humidité actuelle.
            </p>
          </div>
          <p className="mt-2 border-t border-emerald-100 pt-2 text-[11px] leading-relaxed text-stone-500">
            Estimations météo et cartes de sol à l’échelle régionale : elles ne remplacent pas une mesure
            sur place ni un conseil agronomique.
          </p>
        </section>
      )}

      {/* Mesures secondaires */}
      <dl className="mt-auto grid grid-cols-2 gap-x-4 border-t border-stone-100 pt-2 [&>div:nth-child(-n+2)]:border-b [&>div:nth-child(-n+2)]:border-stone-100">
        <Reading
          icon={Droplets}
          color="text-sky-500/80"
          label="Surface (0–1 cm)"
          value={formatNumber(moisture)}
        />
        <Reading
          icon={Sprout}
          color="text-emerald-600/80"
          label="Profondeur 3–9 cm"
          value={formatNumber(deeperMoisture)}
        />
        <Reading
          icon={Thermometer}
          color="text-orange-500/80"
          label="Température du sol"
          value={formatNumber(soilTemperature, 1)}
          unit={soilTemperature === null ? undefined : '°C'}
        />
        <Reading
          icon={CloudRain}
          color="text-teal-600/80"
          label="Pluie, 7 derniers jours"
          value={rainfall === null ? '—' : formatNumber(rainfall, 0)}
          unit={rainfall === null ? undefined : 'mm'}
        />
      </dl>

      <p className="mt-2 h-4 overflow-hidden whitespace-nowrap text-[11px] leading-4 tabular-nums text-stone-500">
        {air.length > 0
          ? air.join('  ·  ')
          : loading
            ? 'Mise à jour des conditions météo…'
            : 'Conditions météo indisponibles.'}
      </p>
    </section>
  )
}