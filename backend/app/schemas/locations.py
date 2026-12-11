from pydantic import BaseModel, Field


class FavoriteCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class FavoriteLocation(FavoriteCreate):
    id: str
    created_at: str
