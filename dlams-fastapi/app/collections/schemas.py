"""Request and response schemas for collections and read-only sharing."""

from datetime import datetime
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.collections.books.schemas import BookResponse
from app.collections.video_games.schemas import ConsoleResponse, GameResponse
from app.models.collection import CollectionAccess, CollectionType, ItemStatus
from app.schemas import BlankToNone, RequestSchema, RequiredText


class CollectionCreate(RequestSchema):
    name: RequiredText = Field(max_length=100)
    type: CollectionType = CollectionType.VIDEO_GAME


class CollectionUpdate(RequestSchema):
    name: RequiredText = Field(max_length=100)


class CollectionResponse(BaseModel):
    id: int
    owner_id: int
    name: str
    type: CollectionType
    access: CollectionAccess


class GrantCreate(RequestSchema):
    username: str = Field(min_length=1)


class GrantResponse(BaseModel):
    user_id: int
    username: str


class GrantListResponse(BaseModel):
    grants: list[GrantResponse]


class CollectionListResponse(BaseModel):
    collections: list[CollectionResponse]


class LinkCreate(RequestSchema):
    name: Annotated[str | None, Field(max_length=50), BlankToNone] = None


class LinkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str | None
    token: str
    created_at: datetime


class LinkListResponse(BaseModel):
    links: list[LinkResponse]


class ItemType(str, Enum):
    CONSOLE = "console"
    GAME = "game"
    BOOK = "book"


class ItemResponse(BaseModel):
    type: ItemType
    id: int
    collection_id: int
    collection_name: str
    status: ItemStatus
    title: str
    keywords: list[str]
    details: list[str]


class ItemListResponse(BaseModel):
    items: list[ItemResponse]


class ItemCount(BaseModel):
    type: ItemType
    count: int
    wanted_count: int


class CollectionItemCounts(BaseModel):
    collection_id: int
    counts: list[ItemCount]


class CollectionItemCountsListResponse(BaseModel):
    collections: list[CollectionItemCounts]


class SharedCollectionResponse(BaseModel):
    name: str
    type: CollectionType
    consoles: list[ConsoleResponse]
    games: list[GameResponse]
    books: list[BookResponse]
