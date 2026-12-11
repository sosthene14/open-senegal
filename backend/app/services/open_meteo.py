from typing import Any

import httpx

from app.services.upstream import get_json

FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"

HOURLY_VARIABLES = [
    "soil_moisture_0_to_1cm",
    "soil_moisture_3_to_9cm",
    "soil_moisture_9_to_27cm",
    "soil_moisture_27_to_81cm",
    "soil_temperature_0cm",
    "soil_temperature_6cm",
    "precipitation",
    "evapotranspiration",
    "temperature_2m",
    "relative_humidity_2m",
    "wind_speed_10m",
]
DAILY_VARIABLES = [
    "precipitation_sum",
    "et0_fao_evapotranspiration",
    "temperature_2m_mean",
    "wind_speed_10m_max",
]


def _coordinates(latitude: float, longitude: float) -> dict[str, float]:
    return {"latitude": latitude, "longitude": longitude}


async def get_conditions(
    client: httpx.AsyncClient,
    latitude: float,
    longitude: float,
    forecast_days: int,
) -> dict[str, Any]:
    params: dict[str, Any] = {
        **_coordinates(latitude, longitude),
        "hourly": ",".join(HOURLY_VARIABLES),
        "daily": ",".join(DAILY_VARIABLES),
        "past_days": 7,
        "forecast_days": forecast_days,
        "timezone": "auto",
    }
    return await get_json(client, "Open-Meteo", FORECAST_URL, params)


async def get_history(
    client: httpx.AsyncClient,
    latitude: float,
    longitude: float,
    start_date: str,
    end_date: str,
) -> dict[str, Any]:
    params: dict[str, Any] = {
        **_coordinates(latitude, longitude),
        "start_date": start_date,
        "end_date": end_date,
        "hourly": ",".join(HOURLY_VARIABLES),
        "daily": ",".join(DAILY_VARIABLES),
        "timezone": "auto",
    }
    return await get_json(client, "Open-Meteo Archive", ARCHIVE_URL, params)


async def search_locations(
    client: httpx.AsyncClient,
    query: str,
    count: int,
) -> dict[str, Any]:
    params = {
        "name": query,
        "count": count,
        "language": "fr",
        "format": "json",
    }
    return await get_json(client, "Open-Meteo Geocoding", GEOCODING_URL, params)
