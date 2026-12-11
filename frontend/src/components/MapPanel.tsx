import { useEffect, useRef, useState } from 'react'
import {
  Info,
  MapPin,
  Maximize2,
  Minimize2,
  MousePointerClick,
  X,
} from 'lucide-react'
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  Tooltip,
  WMSTileLayer,
  useMap,
  useMapEvents,
} from 'react-leaflet'
import type { LatLng } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { cities } from '../types'
import type { Location } from '../types'

const MARKER = {
  city: '#059669', // emerald-600
  selected: '#1c1917', // stone-900
  custom: '#047857', // emerald-700
  ring: '#ffffff',
}

const tooltipClass =
  '!rounded-md !border !border-stone-200 !bg-white !px-2 !py-1 !text-xs !font-medium !text-stone-800 !shadow-sm before:!hidden'

const SOIL_LAYERS = {
  clay: {
    label: 'Argile',
    buttonLabel: 'Argile',
    map: 'clay',
    layer: 'clay_0-5cm_mean',
    description:
      "Particules très fines : un sol plus argileux retient généralement davantage l’eau.",
    unit: 'g/kg (100 g/kg = 10 %)',
  },
  sand: {
    label: 'Sable',
    buttonLabel: 'Sable',
    map: 'sand',
    layer: 'sand_0-5cm_mean',
    description:
      "Grains plus gros : un sol sableux laisse généralement l’eau s’infiltrer plus vite.",
    unit: 'g/kg (100 g/kg = 10 %)',
  },
  ph: {
    label: 'Acidité (pH)',
    buttonLabel: 'pH',
    map: 'phh2o',
    layer: 'phh2o_0-5cm_mean',
    description:
      'Le pH indique l’acidité : sous 7, le sol est acide ; 7 est neutre ; au-dessus de 7, il est basique.',
    unit: 'échelle de pH, sans unité',
  },
  soc: {
    label: 'Carbone organique',
    buttonLabel: 'Carbone org.',
    map: 'soc',
    layer: 'soc_0-5cm_mean',
    description:
      'Le carbone organique est lié à la matière organique. Il contribue à la qualité du sol, sans mesurer à lui seul sa fertilité.',
    unit: 'g/kg (100 g/kg = 10 %)',
  },
} as const
const SOIL_LAYER_KEYS = ['clay', 'sand', 'ph', 'soc'] as const

function MapEvents({ onSelect }: { onSelect: (point: Location) => void }) {
  useMapEvents({
    click(event: { latlng: LatLng }) {
      onSelect({
        name: `Point ${event.latlng.lat.toFixed(2)}, ${event.latlng.lng.toFixed(2)}`,
        latitude: event.latlng.lat,
        longitude: event.latlng.lng,
      })
    },
  })
  return null
}

function MapFocus({
  point,
  mapClickPoint,
}: {
  point: Location
  mapClickPoint: { current: Location | null }
}) {
  const map = useMap()
  useEffect(() => {
    const clickedPoint = mapClickPoint.current
    mapClickPoint.current = null
    if (
      clickedPoint?.latitude === point.latitude &&
      clickedPoint.longitude === point.longitude
    ) {
      return
    }

    map.flyTo([point.latitude, point.longitude], Math.max(map.getZoom(), 7), {
      duration: 0.65,
    })
  }, [map, mapClickPoint, point.latitude, point.longitude])
  return null
}

function ResizeMapOnFullscreen() {
  const map = useMap()

  useEffect(() => {
    const resize = () => {
      window.requestAnimationFrame(() => map.invalidateSize())
    }
    document.addEventListener('fullscreenchange', resize)
    return () => document.removeEventListener('fullscreenchange', resize)
  }, [map])

  return null
}

export function MapPanel({
  location,
  onSelect,
  onFullscreenChange,
}: {
  location: Location
  onSelect: (point: Location) => void
  onFullscreenChange: (fullscreen: boolean) => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const mapClickPoint = useRef<Location | null>(null)
  const [selectedSoil, setSelectedSoil] =
    useState<keyof typeof SOIL_LAYERS>('ph')
  const [legendOpen, setLegendOpen] = useState(false)
  const [legendError, setLegendError] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const soilLayer = SOIL_LAYERS[selectedSoil]
  const legendUrl =
    `https://maps.isric.org/mapserv?map=/map/${soilLayer.map}.map` +
    `&service=WMS&version=1.3.0&request=GetLegendGraphic&sld_version=1.1.0` +
    `&layer=${soilLayer.layer}&format=image/png&STYLE=default`
  const selectedCity = cities.find(
    (city) =>
      city.latitude === location.latitude &&
      city.longitude === location.longitude,
  )
  const selectMapPoint = (point: Location) => {
    mapClickPoint.current = point
    onSelect(point)
  }

  useEffect(() => {
    const updateFullscreen = () => {
      const target = panelRef.current?.parentElement
      const fullscreen = document.fullscreenElement === target
      setIsFullscreen(fullscreen)
      onFullscreenChange(fullscreen)
      setFullscreenError('')
    }
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [onFullscreenChange])

  const toggleFullscreen = async () => {
    const target = panelRef.current?.parentElement
    if (!target) {
      setFullscreenError('Impossible d’ouvrir la carte en plein écran.')
      return
    }

    setFullscreenError('')
    try {
      if (document.fullscreenElement === target) {
        await document.exitFullscreen()
      } else {
        await target.requestFullscreen()
      }
    } catch {
      setFullscreenError('Impossible d’ouvrir la carte en plein écran.')
    }
  }

  return (
    <div
      ref={panelRef}
      className="relative isolate h-[min(70dvh,640px)] min-h-[400px] overflow-hidden rounded-xl border border-stone-200 bg-stone-100 max-[700px]:h-[clamp(220px,34dvh,300px)] max-[700px]:min-h-[220px] min-[901px]:h-full min-[901px]:min-h-0"
    >
      <MapContainer
        center={[location.latitude, location.longitude]}
        zoom={7}
        scrollWheelZoom
        zoomControl={false}
        attributionControl={false}
        className="!absolute !inset-0 !h-full !w-full !bg-stone-100"
      >
        {/* Fond CARTO Voyager */}
        <TileLayer
          attribution='&copy; OpenStreetMap contributors &copy; CARTO'
          url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${import.meta.env.VITE_CARTO_URL}`}
        />
        <WMSTileLayer
          key={selectedSoil}
          url={`https://maps.isric.org/mapserv?map=/map/${SOIL_LAYERS[selectedSoil].map}.map`}
          layers={SOIL_LAYERS[selectedSoil].layer}
          format="image/png"
          transparent
          opacity={0.65}
          attribution="SoilGrids © ISRIC (CC-BY 4.0)"
        />
        <MapEvents onSelect={selectMapPoint} />
        <MapFocus point={location} mapClickPoint={mapClickPoint} />
        <ResizeMapOnFullscreen />

        {cities.map((city) => {
          const active = selectedCity?.name === city.name
          return (
            <CircleMarker
              key={city.name}
              center={[city.latitude, city.longitude]}
              radius={active ? 7 : 5}
              pathOptions={{
                color: MARKER.ring,
                weight: 2,
                fillColor: active ? MARKER.selected : MARKER.city,
                fillOpacity: 1,
              }}
              eventHandlers={{
                click: (event) => {
                  event.originalEvent.stopPropagation()
                  onSelect(city)
                },
              }}
            >
              <Tooltip direction="top" offset={[0, -6]} className={tooltipClass}>
                {city.name}
              </Tooltip>
            </CircleMarker>
          )
        })}

        {!selectedCity && (
          <CircleMarker
            center={[location.latitude, location.longitude]}
            radius={7}
            pathOptions={{
              color: MARKER.ring,
              weight: 2,
              fillColor: MARKER.custom,
              fillOpacity: 1,
            }}
          >
            <Tooltip direction="top" offset={[0, -6]} className={tooltipClass}>
              {location.name}
            </Tooltip>
          </CircleMarker>
        )}
      </MapContainer>

      {/* Point sélectionné */}
      <div className="absolute left-3 top-3 z-[500] flex max-w-[calc(100%-1.5rem)] items-center gap-2.5 rounded-lg border border-stone-200 bg-white/95 px-3 py-2 shadow-sm">
        <MapPin size={16} className="shrink-0 text-emerald-600/80" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-stone-900">{location.name}</p>
          <p className="text-[11px] tabular-nums text-stone-500">
            {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
          </p>
        </div>
      </div>

      {/* Aide */}
      <div className="absolute right-3 top-3 z-[500] flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <p className="hidden items-center gap-1.5 rounded-md bg-white/90 px-2 py-1 text-[11px] text-stone-600 sm:flex">
            <MousePointerClick size={13} className="text-stone-400" />
            Cliquez pour choisir un point
          </p>
          <button
            type="button"
            aria-label={
              isFullscreen
                ? 'Quitter la vue plein écran'
                : 'Afficher la carte et les mesures en plein écran'
            }
            aria-pressed={isFullscreen}
            title={
              isFullscreen
                ? 'Quitter le plein écran'
                : 'Afficher la carte et les mesures en plein écran'
            }
            onClick={toggleFullscreen}
            className="grid size-9 place-items-center rounded-lg border border-stone-200 bg-white/95 text-stone-700 hover:bg-white"
          >
            {isFullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
        {fullscreenError && (
          <p
            role="alert"
            className="max-w-56 rounded-md border border-stone-200 bg-white/95 px-2 py-1 text-xs text-stone-700"
          >
            {fullscreenError}
          </p>
        )}
      </div>

      {/* Sélecteurs de villes et de couche de sol */}
      <div className="absolute inset-x-3 bottom-3 z-[500] flex flex-wrap items-end justify-between gap-2">
        <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-stone-200 bg-white/95 p-1 shadow-sm">
          {cities.map((city) => {
            const active = selectedCity?.name === city.name
            return (
              <button
                key={city.name}
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(city)}
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {city.name}
              </button>
            )
          })}
        </div>
        <div
          className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-stone-200 bg-white/95 p-1 shadow-sm"
          role="group"
          aria-label="Couche de sol, profondeur 0 à 5 cm"
        >
          <span className="shrink-0 px-1 text-[10px] text-stone-500">Sol</span>
          {SOIL_LAYER_KEYS.map((key) => {
            const layer = SOIL_LAYERS[key]
            const active = selectedSoil === key
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                title={`${layer.label} · profondeur 0–5 cm`}
                onClick={() => {
                  setSelectedSoil(key)
                  setLegendError(false)
                }}
                className={`shrink-0 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                {layer.buttonLabel}
              </button>
            )
          })}
          <button
            type="button"
            aria-controls="soil-legend"
            aria-expanded={legendOpen}
            onClick={() => setLegendOpen((open) => !open)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100"
          >
            <Info size={14} />
            Légende
          </button>
        </div>
      </div>

      {legendOpen && (
        <aside
          id="soil-legend"
          className="absolute right-3 bottom-20 z-[600] max-h-[calc(100%-5rem)] w-64 overflow-y-auto rounded-lg border border-stone-200 bg-white/95 p-3 shadow-sm"
          aria-label={`Légende SoilGrids : ${soilLayer.label}`}
        >
          <header className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-stone-800">
                {soilLayer.label} · 0–5 cm
              </p>
              <p className="mt-0.5 text-[10px] text-stone-500">
                Ce que montre la carte
              </p>
            </div>
            <button
              type="button"
              aria-label="Fermer la légende"
              onClick={() => setLegendOpen(false)}
              className="grid size-6 shrink-0 place-items-center rounded text-stone-500 hover:bg-stone-100"
            >
              <X size={14} />
            </button>
          </header>
          <p className="mt-2 text-xs leading-relaxed text-stone-700">
            {soilLayer.description}
          </p>
          <p className="mt-2 text-[11px] text-stone-600">
            Unité : <span className="font-medium">{soilLayer.unit}</span>
          </p>
          <details className="mt-2 border-t border-stone-100 pt-2">
            <summary className="cursor-pointer text-[11px] font-medium text-stone-700">
              Voir l’échelle chiffrée et les couleurs
            </summary>
            {legendError ? (
              <p className="mt-2 text-xs text-stone-600">
                L’échelle est indisponible pour le moment.
              </p>
            ) : (
              <div className="mt-2 max-h-36 overflow-y-auto">
                <img
                  key={selectedSoil}
                  src={legendUrl}
                  alt={`Échelle officielle des valeurs pour ${soilLayer.label}`}
                  onError={() => setLegendError(true)}
                  className="h-auto w-[57px]"
                />
              </div>
            )}
          </details>
          <p className="mt-2 text-[10px] leading-relaxed text-stone-500">
            Estimation SoilGrids à environ 250 m, pas une analyse de la parcelle.
            Une zone transparente signifie qu’aucune valeur n’est affichée.
          </p>
        </aside>
      )}

      <span className="absolute bottom-0 right-0 z-[400] max-w-[calc(100%-1rem)] rounded-tl bg-white/75 px-1.5 py-0.5 text-right text-[9px] text-stone-500">
        © OpenStreetMap contributors · © CARTO · SoilGrids © ISRIC (CC-BY 4.0)
      </span>
    </div>
  )
}