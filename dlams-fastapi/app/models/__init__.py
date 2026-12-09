"""init for exporting all models"""

from app.models.books import Author, Book, BookFormat
from app.models.collection import (
    Collection,
    CollectionAccess,
    CollectionGrant,
    CollectionLink,
    CollectionType,
    ItemStatus,
)
from app.models.user import RegistrationInvitation, User, UserRole
from app.models.video_games import (
    Console,
    ConsoleLabel,
    Game,
    VideoGameCondition,
)

__all__ = [
    "Author",
    "Book",
    "BookFormat",
    "Console",
    "Collection",
    "CollectionAccess",
    "CollectionGrant",
    "CollectionLink",
    "CollectionType",
    "ConsoleLabel",
    "Game",
    "ItemStatus",
    "RegistrationInvitation",
    "VideoGameCondition",
    "User",
    "UserRole",
]
