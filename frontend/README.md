# Sol Sénégal — Frontend

Interface React + TypeScript + Vite + Tailwind CSS pour le backend FastAPI.

## Démarrage avec Bun

Depuis la racine du projet :

```powershell
Set-Location frontend
Copy-Item .env.example .env
bun install
bun dev
```

Le backend doit tourner séparément sur `http://localhost:8000` :

```powershell
Set-Location backend
uvicorn app.main:app --reload
```

Vite démarre par défaut sur `http://localhost:5173`. L’URL du backend est
configurable avec `VITE_API_URL` dans `.env`. Renseigne également ta clé
publique CARTO dans `VITE_CARTO_URL` pour afficher le fond de carte.

## Organisation

- `src/components/` : en-tête, carte, jauge et historique.
- `src/hooks/useWeather.ts` : chargement des conditions météo.
- `src/services/api.ts` : client HTTP vers FastAPI.
- `src/utils/weather.ts` : formatage et préparation des séries météo.

La mise en page et les styles de l’interface utilisent Tailwind CSS. La feuille
`src/index.css` ne fait qu’importer Tailwind ; Leaflet fournit ses styles de carte.

## Vérification et production

```powershell
bun run build
bun run lint
bun run preview
```

La carte utilise CARTO Voyager, avec des couches SoilGrids pour les propriétés
du sol. Les mesures météo et les favoris proviennent de l’API ; quand le
backend est indisponible, l’interface affiche explicitement l’erreur au lieu
d’inventer des valeurs.
