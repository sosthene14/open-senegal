import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    app_name: str
    api_prefix: str
    database_path: str
    cors_origins: list[str]
    http_timeout_seconds: float


def get_settings() -> Settings:
    origins = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://localhost:5173,http://127.0.0.1:5173",
    )
    return Settings(
        app_name=os.getenv("APP_NAME", "Open Senegal API"),
        api_prefix=os.getenv("API_PREFIX", "/api/v1").rstrip("/"),
        database_path=os.getenv("DATABASE_PATH", "data/favorites.sqlite3"),
        cors_origins=[origin.strip() for origin in origins.split(",") if origin.strip()],
        http_timeout_seconds=float(os.getenv("HTTP_TIMEOUT_SECONDS", "15")),
    )


settings = get_settings()
