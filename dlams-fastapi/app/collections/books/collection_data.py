from collections.abc import Sequence

from sqlalchemy import delete, exists, select
from sqlalchemy.orm import Session

from app.collections.books.author_routes import get_or_create_author
from app.collections.item_counts import (
    CountsByCollectionAndStatus,
    count_by_collection_and_status,
)
from app.collections.schemas import ItemType
from app.models import Author, Book


def copy_book_collection(
    db: Session,
    source_id: int,
    copy_id: int,
    owner_id: int,
) -> None:
    books = db.execute(
        select(Book, Author.name)
        .join(Author, Author.id == Book.author_id)
        .where(Book.collection_id == source_id)
        .order_by(Book.id)
    ).all()
    for book, author_name in books:
        author = get_or_create_author(db, owner_id, author_name)
        db.add(
            Book(
                collection_id=copy_id,
                author_id=author.id,
                status=book.status,
                title=book.title,
                edition=book.edition,
                format=book.format,
                finished_reading=book.finished_reading,
            )
        )


def delete_books(db: Session, collection_ids: Sequence[int]) -> None:
    author_ids = db.scalars(
        select(Book.author_id).where(Book.collection_id.in_(collection_ids)).distinct()
    ).all()
    db.execute(delete(Book).where(Book.collection_id.in_(collection_ids)))
    if author_ids:
        db.execute(
            delete(Author).where(
                Author.id.in_(author_ids),
                ~exists().where(Book.author_id == Author.id),
            )
        )


def count_books(
    db: Session, collection_ids: Sequence[int]
) -> dict[ItemType, CountsByCollectionAndStatus]:
    return {
        ItemType.BOOK: count_by_collection_and_status(db, Book, collection_ids),
    }
