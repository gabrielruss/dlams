"""Books in the type-neutral shape that search uses."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.collections.schemas import ItemResponse, ItemType
from app.dates import date_to_month_day_year
from app.models import Author, Book, Collection, ItemStatus


def _book_keywords(book: Book, author: str) -> list[str]:
    return [author, book.edition] if book.edition else [author]


def _book_details(book: Book) -> list[str]:
    details = [book.format] if book.format else []
    if book.finished_reading:
        details.append(f"Finished {date_to_month_day_year(book.finished_reading)}")
    return details


def owned_book_items(db: Session, owner_id: int) -> list[ItemResponse]:
    books = db.execute(
        select(Book, Author.name, Collection.name)
        .join(Author, Author.id == Book.author_id)
        .join(Collection, Collection.id == Book.collection_id)
        .where(Collection.owner_id == owner_id)
    ).all()
    return [
        ItemResponse(
            type=ItemType.BOOK,
            id=book.id,
            collection_id=book.collection_id,
            collection_name=collection_name,
            status=ItemStatus(book.status),
            title=book.title,
            keywords=_book_keywords(book, author),
            details=_book_details(book),
        )
        for book, author, collection_name in books
    ]
