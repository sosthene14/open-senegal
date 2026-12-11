import httpx
from fastapi import Request

from app.repositories.favorites import FavoriteRepository


def get_http_client(request: Request) -> httpx.AsyncClient:
    return request.app.state.http_client


def get_favorite_repository(request: Request) -> FavoriteRepository:
    return request.app.state.favorite_repository
