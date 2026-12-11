from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.dependencies import get_favorite_repository, get_http_client
from app.repositories.favorites import FavoriteRepository
from app.schemas.locations import FavoriteCreate, FavoriteLocation
from app.services.open_meteo import search_locations

router = APIRouter(prefix="/locations", tags=["Lieux"])


@router.get("/search")
async def search(
    q: str = Query(min_length=2, max_length=120),
    count: int = Query(default=10, ge=1, le=20),
    client: httpx.AsyncClient = Depends(get_http_client),
) -> dict[str, Any]:
    return await search_locations(client, q, count)


@router.get("/favorites", response_model=list[FavoriteLocation])
def list_favorites(
    repository: FavoriteRepository = Depends(get_favorite_repository),
) -> list[FavoriteLocation]:
    return repository.list()


@router.post("/favorites", response_model=FavoriteLocation, status_code=201)
def create_favorite(
    favorite: FavoriteCreate,
    repository: FavoriteRepository = Depends(get_favorite_repository),
) -> FavoriteLocation:
    return repository.create(favorite)


@router.delete("/favorites/{favorite_id}", status_code=204)
def delete_favorite(
    favorite_id: str,
    repository: FavoriteRepository = Depends(get_favorite_repository),
) -> None:
    if not repository.delete(favorite_id):
        raise HTTPException(status_code=404, detail="Favori introuvable.")
