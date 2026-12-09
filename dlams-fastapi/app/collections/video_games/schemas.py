"""API schemas for console inventory and video-game records."""

from datetime import UTC, date, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field

from app.collections.item_status import RefusedWhenWanted, RequiredWhenOwned
from app.models import ItemStatus
from app.models.video_games import VideoGameCondition
from app.schemas import BlankToNone, RequestSchema, RequiredText


def _not_in_the_future(value: date) -> date:
    if value > datetime.now(UTC).date():
        raise ValueError("Last played can't be in the future")
    return value


LastPlayedDate = Annotated[date, AfterValidator(_not_in_the_future)]

OwnedCondition = Annotated[
    VideoGameCondition | None,
    RequiredWhenOwned,
    RefusedWhenWanted,
    Field(validate_default=True),
]


class ConsoleCreate(RequestSchema):
    status: ItemStatus = ItemStatus.OWNED
    label: RequiredText = Field(max_length=100)
    edition: Annotated[str | None, Field(max_length=100), BlankToNone] = None
    condition: OwnedCondition = None


class ConsoleUpdate(RequestSchema):
    status: ItemStatus
    label: RequiredText = Field(max_length=100)
    edition: Annotated[str | None, Field(max_length=100), BlankToNone] = None
    condition: OwnedCondition = None


class ConsoleResponse(BaseModel):
    id: int
    status: ItemStatus
    console_label_id: int
    label: str
    edition: str | None
    condition: VideoGameCondition | None


class ConsoleListResponse(BaseModel):
    consoles: list[ConsoleResponse]


class ConsoleLabelResponse(BaseModel):
    id: int
    name: str


class ConsoleLabelListResponse(BaseModel):
    labels: list[ConsoleLabelResponse]


class GameCreate(RequestSchema):
    status: ItemStatus = ItemStatus.OWNED
    name: RequiredText = Field(max_length=200)
    condition: OwnedCondition = None
    console_label: RequiredText = Field(max_length=100)
    last_played: Annotated[LastPlayedDate | None, RefusedWhenWanted] = None
    completed: Annotated[bool, RefusedWhenWanted] = False


class GameUpdate(RequestSchema):
    status: ItemStatus
    name: RequiredText = Field(max_length=200)
    condition: OwnedCondition = None
    console_label: RequiredText = Field(max_length=100)
    last_played: Annotated[LastPlayedDate | None, RefusedWhenWanted] = None
    completed: Annotated[bool, RefusedWhenWanted] = False


class GameResponse(BaseModel):
    id: int
    status: ItemStatus
    name: str
    condition: VideoGameCondition | None
    console_label_id: int
    console_label: str
    last_played: date | None
    completed: bool


class GameListResponse(BaseModel):
    games: list[GameResponse]
