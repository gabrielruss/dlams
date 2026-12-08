from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.sandbox import check_item_limit
from app.collections.books.author_routes import (
    delete_author_if_unused,
    get_author,
    get_or_create_author,
)
from app.collections.books.schemas import (
    BookCreate,
    BookListResponse,
    BookResponse,
    BookUpdate,
)
from app.collections.collection_types import require_collection_type
from app.collections.permissions import ReadableCollectionDep, WritableCollectionDep
from app.models import (
    Author,
    Book,
    BookFormat,
    Collection,
    CollectionType,
    ItemStatus,
)
from app.utils import DbSessionDep

books_router = APIRouter(prefix="/collections/{collection_id}", tags=["books"])


def _book_response(book: Book, author: Author) -> BookResponse:
    return BookResponse(
        id=book.id,
        status=ItemStatus(book.status),
        title=book.title,
        author_id=author.id,
        author=author.name,
        edition=book.edition,
        format=BookFormat(book.format) if book.format else None,
        finished_reading=book.finished_reading,
    )


def _get_collection_book(db: Session, collection: Collection, book_id: int) -> Book:
    book = db.scalar(
        select(Book).where(Book.id == book_id, Book.collection_id == collection.id)
    )
    if book is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Book not found",
        )
    return book


def collection_books(db: Session, collection_id: int) -> list[BookResponse]:
    rows = db.execute(
        select(Book, Author)
        .join(Author, Author.id == Book.author_id)
        .where(Book.collection_id == collection_id)
        .order_by(Book.id)
    ).all()
    return [_book_response(book, author) for book, author in rows]


@books_router.post("/books", status_code=status.HTTP_201_CREATED)
def create_book(
    request: BookCreate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> BookResponse:
    require_collection_type(collection, CollectionType.BOOK)
    check_item_limit(db, collection)
    author = get_or_create_author(db, collection.owner_id, request.author)
    book = Book(
        collection_id=collection.id,
        author_id=author.id,
        status=request.status.value,
        title=request.title,
        edition=request.edition,
        format=request.format.value if request.format else None,
        finished_reading=request.finished_reading,
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return _book_response(book, author)


@books_router.get("/books")
def list_books(
    collection: ReadableCollectionDep,
    db: DbSessionDep,
) -> BookListResponse:
    return BookListResponse(books=collection_books(db, collection.id))


@books_router.put("/books/{book_id}")
def update_book(
    book_id: int,
    request: BookUpdate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> BookResponse:
    book = _get_collection_book(db, collection, book_id)
    old_author = get_author(db, book.author_id)
    author = get_or_create_author(db, collection.owner_id, request.author)
    book.status = request.status.value
    book.title = request.title
    book.edition = request.edition
    book.format = request.format.value if request.format else None
    book.finished_reading = request.finished_reading
    if author.id == old_author.id:
        author.name = request.author
    else:
        book.author_id = author.id
        db.flush()
        delete_author_if_unused(db, old_author)
    db.commit()
    db.refresh(book)
    return _book_response(book, author)


@books_router.delete("/books/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_book(
    book_id: int,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> Response:
    book = _get_collection_book(db, collection, book_id)
    author = get_author(db, book.author_id)
    db.delete(book)
    db.flush()
    delete_author_if_unused(db, author)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
