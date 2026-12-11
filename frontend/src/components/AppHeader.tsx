import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Heart, MapPin, Search, Sprout, X } from 'lucide-react'
import { requestJson } from '../services/api'
import type { Favorite, GeoResult, Location } from '../types'

const samePoint = (a: Location, b: Location) =>
  Math.abs(a.latitude - b.latitude) < 0.001 && Math.abs(a.longitude - b.longitude) < 0.001

/** Ferme un menu au clic extérieur ou sur Échap. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) close()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return ref
}

function LocationSearch({ onSelect }: { onSelect: (location: Location) => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeoResult[]>([])
  const [error, setError] = useState('')

  const reset = () => {
    setQuery('')
    setResults([])
    setError('')
  }
  const ref = useDismiss(results.length > 0, () => setResults([]))

  useEffect(() => {
    const controller = new AbortController()
    if (query.trim().length < 2) return () => controller.abort()

    const timeout = window.setTimeout(() => {
      requestJson<{ results?: GeoResult[] }>(
        `/locations/search?q=${encodeURIComponent(query.trim())}&count=6`,
        { signal: controller.signal },
      )
        .then((response) => {
          setResults(response.results ?? [])
          setError('')
        })
        .catch((reason: unknown) => {
          if (reason instanceof DOMException && reason.name === 'AbortError') return
          setResults([])
          setError('Recherche indisponible. Vérifiez le backend.')
        })
    }, 350)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [query])

  return (
    <div
      ref={ref}
      className="relative col-span-2 col-start-1 row-start-2 min-[701px]:col-span-1 min-[701px]:col-start-2 min-[701px]:row-start-1"
    >
      <div className="flex h-10 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 transition focus-within:border-stone-400 focus-within:ring-2 focus-within:ring-stone-100">
        <Search size={16} className="shrink-0 text-stone-400" aria-hidden="true" />
        <input
          aria-label="Rechercher un lieu"
          className="w-full min-w-0 border-0 bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400"
          placeholder="Rechercher une ville, un village…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setResults([])
            setError('')
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Effacer la recherche"
            onClick={reset}
            className="grid size-6 shrink-0 place-items-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-600"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {results.length > 0 && (
        <ul className="absolute inset-x-0 top-[calc(100%+6px)] z-[1100] overflow-hidden rounded-lg border border-stone-200 bg-white p-1 shadow-lg shadow-stone-900/5">
          {results.map((result) => (
            <li key={result.id}>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-stone-50"
                onClick={() => {
                  onSelect(result)
                  reset()
                }}
              >
                <MapPin size={15} className="shrink-0 text-emerald-600/80" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-stone-900">
                    {result.name}
                  </span>
                  <span className="block truncate text-xs text-stone-500">
                    {[result.admin1, result.country].filter(Boolean).join(', ')}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className="absolute left-0 top-[calc(100%+4px)] z-10 text-xs text-red-700">{error}</p>
      )}
    </div>
  )
}

function FavoritesMenu({
  location,
  onSelect,
}: {
  location: Location
  onSelect: (location: Location) => void
}) {
  const [favorites, setFavorites] = useState<Favorite[]>([])
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')
  const ref = useDismiss(open, () => setOpen(false))

  const current = favorites.find((favorite) => samePoint(favorite, location))
  const isFavorite = Boolean(current)

  useEffect(() => {
    const controller = new AbortController()
    requestJson<Favorite[]>('/locations/favorites', { signal: controller.signal })
      .then(setFavorites)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === 'AbortError') return
        setError('Impossible de charger les favoris.')
      })
    return () => controller.abort()
  }, [])

  const deleteFavorite = async (favorite: Favorite) => {
    setError('')
    try {
      await requestJson<void>(`/locations/favorites/${favorite.id}`, { method: 'DELETE' })
      setFavorites((list) => list.filter((item) => item.id !== favorite.id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Suppression impossible.')
    }
  }

  const toggleFavorite = async () => {
    setError('')
    if (current) return deleteFavorite(current)
    try {
      const favorite = await requestJson<Favorite>('/locations/favorites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(location),
      })
      setFavorites((list) => [favorite, ...list])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Action impossible.')
      setOpen(true)
    }
  }

  return (
    <div
      ref={ref}
      className="relative col-start-2 row-start-1 justify-self-end min-[701px]:col-start-3"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
        className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors ${
          open
            ? 'border-stone-300 bg-stone-50 text-stone-900'
            : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
        }`}
      >
        <Heart
          size={16}
          className={isFavorite ? 'text-rose-500' : 'text-stone-400'}
          fill={isFavorite ? 'currentColor' : 'none'}
        />
        <span>Favoris</span>
        {favorites.length > 0 && (
          <span className="rounded bg-stone-100 px-1.5 text-xs tabular-nums text-stone-600">
            {favorites.length}
          </span>
        )}
        <ChevronDown
          size={14}
          className={`text-stone-400 transition-transform max-[700px]:hidden ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-[1100] w-[min(300px,calc(100vw-32px))] rounded-lg border border-stone-200 bg-white shadow-lg shadow-stone-900/5"
        >
          <div className="border-b border-stone-100 p-2">
            <button
              type="button"
              onClick={() => void toggleFavorite()}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-stone-800 hover:bg-stone-50"
            >
              <Heart
                size={15}
                className={isFavorite ? 'text-rose-500' : 'text-stone-400'}
                fill={isFavorite ? 'currentColor' : 'none'}
              />
              <span className="min-w-0 truncate">
                {isFavorite ? 'Retirer des favoris' : `Enregistrer « ${location.name} »`}
              </span>
            </button>
          </div>

          {error && <p className="px-4 pt-3 text-xs text-red-700">{error}</p>}

          <div className="p-2">
            <p className="px-2.5 pb-1 pt-1 text-xs text-stone-500">Lieux enregistrés</p>
            {favorites.length === 0 ? (
              <p className="px-2.5 py-2 text-sm text-stone-400">Aucun lieu pour le moment.</p>
            ) : (
              <ul className="max-h-64 overflow-y-auto">
                {favorites.map((favorite) => {
                  const active = samePoint(favorite, location)
                  return (
                    <li key={favorite.id} className="group flex items-center">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelect(favorite)
                          setOpen(false)
                        }}
                        className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-stone-50 ${
                          active ? 'font-medium text-stone-900' : 'text-stone-700'
                        }`}
                      >
                        <MapPin
                          size={15}
                          className={`shrink-0 ${active ? 'text-emerald-600' : 'text-stone-400'}`}
                        />
                        <span className="truncate">{favorite.name}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Supprimer ${favorite.name}`}
                        onClick={() => void deleteFavorite(favorite)}
                        className="grid size-7 shrink-0 place-items-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export function AppHeader({
  location,
  onSelect,
}: {
  location: Location
  onSelect: (location: Location) => void
}) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-2 min-[701px]:grid-cols-[minmax(180px,1fr)_minmax(240px,1.35fr)_minmax(150px,1fr)] min-[701px]:gap-5 min-[701px]:py-3">
      <button
        type="button"
        onClick={() => onSelect({ name: 'Thiès', latitude: 14.7886, longitude: -16.926 })}
        className="flex w-fit items-center gap-2.5 rounded-md text-stone-900"
      >
        <span className="grid size-8 place-items-center rounded-lg  text-white">
          <Sprout size={28} strokeWidth={2.2}className="text-emerald-600" />
        </span>
        <span className="text-base font-semibold tracking-tight">
          Sol <span className="font-normal text-stone-500">Sénégal</span>
        </span>
      </button>
      <LocationSearch onSelect={onSelect} />
      <FavoritesMenu location={location} onSelect={onSelect} />
      <p className="col-span-2 col-start-1 row-start-3 -mt-1 text-[11px] leading-4 text-stone-500 min-[701px]:col-span-3 min-[701px]:row-start-2 min-[701px]:text-xs">
        Suivez l’humidité des sols et la météo au Sénégal.
      </p>
    </header>
  )
}