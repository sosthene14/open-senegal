from fastapi import APIRouter

from app.api.v1 import locations, soil, weather

api_router = APIRouter()
api_router.include_router(weather.router)
api_router.include_router(soil.router)
api_router.include_router(locations.router)
