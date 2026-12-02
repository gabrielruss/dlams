from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Author


def _find_owner_author(db: Session, owner_id: int, name: str) -> Author | None:
    return db.scalar(
        select(Author).where(
            Author.user_id == owner_id,
            func.lower(Author.name) == name.lower(),
        )
    )


def get_or_create_author(db: Session, owner_id: int, name: str) -> Author:
    normalized_name = name.strip()
    if not normalized_name:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Author cannot be blank",
        )

    author = _find_owner_author(db, owner_id, normalized_name)
    if author is not None:
        return author

    author = Author(user_id=owner_id, name=normalized_name)
    db.add(author)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        author = _find_owner_author(db, owner_id, normalized_name)
        if author is None:
            raise
    return author
