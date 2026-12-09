"""Every item in the signed-in user's own collections, for search."""

from fastapi import APIRouter

from app.auth.utils import CurrentUserDep
from app.collections.books.items import user_book_items
from app.collections.schemas import ItemListResponse
from app.collections.video_games.items import user_video_game_items
from app.utils import DbSessionDep

items_router = APIRouter(prefix="/items", tags=["search"])


@items_router.get("")
def list_user_items(db: DbSessionDep, current_user: CurrentUserDep) -> ItemListResponse:
    items = user_video_game_items(db, current_user.id) + user_book_items(
        db, current_user.id
    )
    items.sort(key=lambda item: (item.title.lower(), item.type.value, item.id))
    return ItemListResponse(items=items)
