from datetime import date
from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import get_http_client
from app.services import open_meteo

router = APIRouter(prefix="/weather", tags=["Météo et humidité du sol"])


@router.get("/conditions")
async def conditions(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    forecast_days: int = Query(default=3, ge=1, le=16),
    client: httpx.AsyncClient = Depends(get_http_client),
) -> dict[str, Any]:
    """Conditions horaires (7 jours passés + prévision) et cumuls journaliers."""
    return await open_meteo.get_conditions(client, latitude, longitude, forecast_days)


@router.get("/history")
async def history(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    start_date: date = Query(),
    end_date: date = Query(),
    client: httpx.AsyncClient = Depends(get_http_client),
) -> dict[str, Any]:
    if start_date > end_date:
        raise HTTPException(status_code=422, detail="start_date doit précéder end_date.")
    return await open_meteo.get_history(
        client,
        latitude,
        longitude,
        start_date.isoformat(),
        end_date.isoformat(),
    )
