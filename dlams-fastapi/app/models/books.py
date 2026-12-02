"""Book inventory models."""

from datetime import date
from enum import Enum

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class BookFormat(str, Enum):
    """Binding choices for books."""

    HARDCOVER = "Hardcover"
    PAPERBACK = "Paperback"


class Author(Base):
    """A book author's name, owned by a user and reused across collections."""

    __tablename__ = "authors"
    __table_args__ = (
        Index(
            "uq_authors_user_name_lower",
            "user_id",
            text("lower(name)"),
            unique=True,
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)


class Book(Base):
    """One owned book in a collection."""

    __tablename__ = "books"
    __table_args__ = (
        CheckConstraint(
            "format IN ('Hardcover', 'Paperback')",
            name="ck_books_format",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author_id: Mapped[int] = mapped_column(
        ForeignKey("authors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    edition: Mapped[str | None] = mapped_column(String(100), nullable=True)
    format: Mapped[str] = mapped_column(String(20), nullable=False)
    finished_reading: Mapped[date | None] = mapped_column(Date, nullable=True)
