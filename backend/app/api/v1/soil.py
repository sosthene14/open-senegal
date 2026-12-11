from typing import Any

import httpx
from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_http_client
from app.services.soilgrids import get_soil_properties

router = APIRouter(prefix="/soil", tags=["Sol"])


@router.get("/properties")
async def soil_properties(
    latitude: float = Query(ge=-90, le=90),
    longitude: float = Query(ge=-180, le=180),
    client: httpx.AsyncClient = Depends(get_http_client),
) -> dict[str, Any]:
    """Propriétés SoilGrids : argile, sable, pH et carbone organique."""
    return await get_soil_properties(client, latitude, longitude)
