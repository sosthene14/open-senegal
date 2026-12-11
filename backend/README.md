# Open Senegal API

Backend FastAPI modulaire pour fournir les données météo, d'humidité du sol,
les propriétés des sols et la recherche/enregistrement de lieux.

## Démarrage

Depuis la racine du projet, place-toi dans le dossier du backend :

```powershell
Set-Location backend
```

Puis exécute :

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload --env-file .env
```

Documentation interactive : `http://127.0.0.1:8000/docs`

## Docker

Depuis la racine du dépôt, crée le fichier de configuration local s'il n'existe
pas encore, puis construis et démarre l'API :

```powershell
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
docker build -t open-senegal-api ./backend
docker run --rm --name open-senegal-api -p 8000:8000 --env-file backend/.env `
  --mount type=volume,source=open-senegal-data,target=/app/data open-senegal-api
```

Le volume `open-senegal-data` conserve les favoris SQLite après l'arrêt ou la
recréation du conteneur. L'image exclut les fichiers `.env` et tourne avec un
utilisateur non privilégié. Vérifie le service sur `http://localhost:8000/health`.

## Routes

- `GET /health` : état du service.
- `GET /api/v1/weather/conditions?latitude=14.7&longitude=-17.4&forecast_days=3` :
  données horaires des sept jours précédents et de la prévision, humidité et
  température du sol, pluie, évapotranspiration, température, vent et humidité
  de l'air; cumuls journaliers inclus.
- `GET /api/v1/weather/history?latitude=14.7&longitude=-17.4&start_date=2024-01-01&end_date=2024-01-31` :
  historique Open-Meteo Archive pour la période demandée.
- `GET /api/v1/soil/properties?latitude=14.7&longitude=-17.4` : propriétés
  SoilGrids (argile, sable, pH, carbone organique) pour plusieurs couches.
- `GET /api/v1/locations/search?q=Thiès` : géocodage Open-Meteo.
- `GET/POST /api/v1/locations/favorites` et
  `DELETE /api/v1/locations/favorites/{favorite_id}` : favoris SQLite.

Les appels externes échoués renvoient une erreur `502` explicite. Les favoris
sont conservés dans `data/favorites.sqlite3` par défaut. Les paramètres de
connexion, le chemin SQLite et les origines CORS se configurent avec les
variables listées dans `.env.example`.

La carte affiche des couches WMS SoilGrids (argile, sable, pH et carbone
organique, profondeur 0–5 cm) directement depuis ISRIC. L'endpoint
`/api/v1/soil/properties` reste disponible pour consulter les valeurs d'un point.

Les couches CHIRPS, comptes utilisateurs, alertes persistantes et génération/
partage d'images ne sont pas exposés dans cette première version.

## Vérification

```powershell
python -m unittest discover -v
```
