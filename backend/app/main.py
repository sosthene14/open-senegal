from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.errors import UpstreamServiceError
from app.repositories.favorites import FavoriteRepository


@asynccontextmanager
async def lifespan(application: FastAPI):
    application.state.http_client = httpx.AsyncClient(
        timeout=settings.http_timeout_seconds,
        follow_redirects=True,
    )
    repository = FavoriteRepository(settings.database_path)
    repository.initialize()
    application.state.favorite_repository = repository
    try:
        yield
    finally:
        await application.state.http_client.aclose()


app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(UpstreamServiceError)
async def handle_upstream_error(
    _request: Request,
    exc: UpstreamServiceError,
) -> JSONResponse:
    return JSONResponse(
        status_code=502,
        content={
            "detail": {
                "service": exc.service,
                "message": exc.message,
            }
        },
    )


@app.get("/health", tags=["Santé"])
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(api_router, prefix=settings.api_prefix)
