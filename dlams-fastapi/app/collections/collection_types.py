from collections.abc import Callable, Sequence
from dataclasses import dataclass

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.collections.books.collection_data import (
    copy_book_collection,
    count_books,
    delete_books,
)
from app.collections.item_counts import CountsByCollectionAndStatus
from app.collections.schemas import ItemType
from app.collections.video_games.collection_data import (
    copy_video_game_collection,
    count_video_game_items,
    delete_video_game_items,
)
from app.models import Collection, CollectionType


@dataclass(frozen=True)
class CollectionTypeFunctions:
    copy_collection: Callable[[Session, int, int, int], None]
    delete_items: Callable[[Session, Sequence[int]], None]
    count_items: Callable[
        [Session, Sequence[int]], dict[ItemType, CountsByCollectionAndStatus]
    ]


collection_type_functions: dict[CollectionType, CollectionTypeFunctions] = {
    CollectionType.VIDEO_GAME: CollectionTypeFunctions(
        copy_collection=copy_video_game_collection,
        delete_items=delete_video_game_items,
        count_items=count_video_game_items,
    ),
    CollectionType.BOOK: CollectionTypeFunctions(
        copy_collection=copy_book_collection,
        delete_items=delete_books,
        count_items=count_books,
    ),
}


def require_collection_type(
    collection: Collection, collection_type: CollectionType
) -> None:
    """Refuse an item that does not belong in this type of collection."""
    if collection.type != collection_type.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This item can't be added to this type of collection",
        )
