from contextlib import contextmanager
import sqlite3
from pathlib import Path
from typing import Iterator
from uuid import uuid4

from app.schemas.locations import FavoriteCreate, FavoriteLocation


class FavoriteRepository:
    def __init__(self, database_path: str) -> None:
        self.database_path = database_path

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        connection = sqlite3.connect(self.database_path)
        try:
            yield connection
            connection.commit()
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()

    def initialize(self) -> None:
        path = Path(self.database_path)
        path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS favorites (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    latitude REAL NOT NULL,
                    longitude REAL NOT NULL,
                    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
                )
                """
            )

    def list(self) -> list[FavoriteLocation]:
        with self._connect() as connection:
            rows = connection.execute(
                """
                SELECT id, name, latitude, longitude, created_at
                FROM favorites
                ORDER BY created_at DESC
                """
            ).fetchall()
        return [
            FavoriteLocation(
                id=row[0],
                name=row[1],
                latitude=row[2],
                longitude=row[3],
                created_at=row[4],
            )
            for row in rows
        ]

    def create(self, favorite: FavoriteCreate) -> FavoriteLocation:
        favorite_id = str(uuid4())
        with self._connect() as connection:
            cursor = connection.execute(
                """
                INSERT INTO favorites (id, name, latitude, longitude)
                VALUES (?, ?, ?, ?)
                """,
                (favorite_id, favorite.name.strip(), favorite.latitude, favorite.longitude),
            )
            if cursor.rowcount != 1:
                raise RuntimeError("La création du favori a échoué.")
            row = connection.execute(
                """
                SELECT id, name, latitude, longitude, created_at
                FROM favorites
                WHERE id = ?
                """,
                (favorite_id,),
            ).fetchone()
        if row is None:
            raise RuntimeError("Le favori créé est introuvable.")
        return FavoriteLocation(
            id=row[0],
            name=row[1],
            latitude=row[2],
            longitude=row[3],
            created_at=row[4],
        )

    def delete(self, favorite_id: str) -> bool:
        with self._connect() as connection:
            cursor = connection.execute(
                "DELETE FROM favorites WHERE id = ?",
                (favorite_id,),
            )
        return cursor.rowcount == 1
