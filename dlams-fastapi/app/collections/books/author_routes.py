from fastapi import APIRouter, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.utils import CurrentUserDep
from app.collections.books.schemas import AuthorListResponse, AuthorResponse
from app.models import Author, Book
from app.utils import DbSessionDep

authors_router = APIRouter(prefix="/authors", tags=["books"])


def get_author(db: Session, author_id: int) -> Author:
    author = db.get(Author, author_id)
    if author is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Author not found",
        )
    return author


def delete_author_if_unused(db: Session, author: Author) -> None:
    """Drop an author once no book uses it."""
    book_id = db.scalar(select(Book.id).where(Book.author_id == author.id).limit(1))
    if book_id is None:
        db.delete(author)


def _find_owner_author(db: Session, owner_id: int, name: str) -> Author | None:
    return db.scalar(
        select(Author).where(
            Author.user_id == owner_id,
            func.lower(Author.name) == name.lower(),
        )
    )


def get_or_create_author(db: Session, owner_id: int, name: str) -> Author:
    author = _find_owner_author(db, owner_id, name)
    if author is not None:
        return author

    author = Author(user_id=owner_id, name=name)
    db.add(author)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        author = _find_owner_author(db, owner_id, name)
        if author is None:
            raise
    return author


@authors_router.get("")
def list_authors(
    db: DbSessionDep,
    current_user: CurrentUserDep,
) -> AuthorListResponse:
    """The signed-in user's authors, for the book form."""
    authors = db.scalars(
        select(Author)
        .where(Author.user_id == current_user.id)
        .order_by(func.lower(Author.name))
    ).all()
    return AuthorListResponse(
        authors=[AuthorResponse(id=author.id, name=author.name) for author in authors]
    )
