from typing import Any

import httpx

from app.services.upstream import get_json

SOILGRIDS_URL = "https://rest.isric.org/soilgrids/v2.0/properties/query"
SOIL_PROPERTIES = ["clay", "sand", "phh2o", "soc"]
SOIL_DEPTHS = ["0-5cm", "5-15cm", "15-30cm", "30-60cm"]


async def get_soil_properties(
    client: httpx.AsyncClient,
    latitude: float,
    longitude: float,
) -> dict[str, Any]:
    params: list[tuple[str, str]] = [
        ("lon", str(longitude)),
        ("lat", str(latitude)),
        ("value", "mean"),
    ]
    params.extend(("property", prop) for prop in SOIL_PROPERTIES)
    params.extend(("depth", depth) for depth in SOIL_DEPTHS)
    return await get_json(client, "SoilGrids", SOILGRIDS_URL, params)
