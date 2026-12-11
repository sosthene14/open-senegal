import tempfile
import unittest
from pathlib import Path

from app.repositories.favorites import FavoriteRepository
from app.schemas.locations import FavoriteCreate


class FavoriteRepositoryTests(unittest.TestCase):
    def test_favorites_can_be_created_listed_and_deleted(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            repository = FavoriteRepository(str(Path(directory) / "favorites.sqlite3"))
            repository.initialize()

            favorite = repository.create(
                FavoriteCreate(name="Thiès", latitude=14.79, longitude=-16.93)
            )

            self.assertEqual(repository.list(), [favorite])
            self.assertTrue(repository.delete(favorite.id))
            self.assertEqual(repository.list(), [])
            self.assertFalse(repository.delete(favorite.id))
