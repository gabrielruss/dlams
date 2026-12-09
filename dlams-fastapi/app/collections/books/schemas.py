"""API schemas for books and authors."""

from datetime import UTC, date, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field

from app.collections.item_status import RefusedWhenWanted, RequiredWhenOwned
from app.models import BookFormat, ItemStatus
from app.schemas import BlankToNone, RequestSchema, RequiredText


def _not_in_the_future(value: date) -> date:
    if value > datetime.now(UTC).date():
        raise ValueError("Finished reading can't be in the future")
    return value


FinishedReadingDate = Annotated[date, AfterValidator(_not_in_the_future)]


class BookCreate(RequestSchema):
    status: ItemStatus = ItemStatus.OWNED
    title: RequiredText = Field(max_length=200)
    author: RequiredText = Field(max_length=200)
    edition: Annotated[str | None, Field(max_length=100), BlankToNone] = None
    format: Annotated[
        BookFormat | None, RequiredWhenOwned, Field(validate_default=True)
    ] = None
    finished_reading: Annotated[FinishedReadingDate | None, RefusedWhenWanted] = None


class BookUpdate(RequestSchema):
    status: ItemStatus
    title: RequiredText = Field(max_length=200)
    author: RequiredText = Field(max_length=200)
    edition: Annotated[str | None, Field(max_length=100), BlankToNone] = None
    format: Annotated[
        BookFormat | None, RequiredWhenOwned, Field(validate_default=True)
    ] = None
    finished_reading: Annotated[FinishedReadingDate | None, RefusedWhenWanted] = None


class BookResponse(BaseModel):
    id: int
    status: ItemStatus
    title: str
    author_id: int
    author: str
    edition: str | None
    format: BookFormat | None
    finished_reading: date | None


class BookListResponse(BaseModel):
    books: list[BookResponse]


class AuthorResponse(BaseModel):
    id: int
    name: str


class AuthorListResponse(BaseModel):
    authors: list[AuthorResponse]
