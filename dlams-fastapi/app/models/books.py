"""Book inventory models."""

from datetime import date
from enum import Enum

from sqlalchemy import CheckConstraint, Date, ForeignKey, Index, String, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models.collection import ItemStatus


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
    """One book in a collection, owned or wanted."""

    __tablename__ = "books"
    __table_args__ = (
        CheckConstraint(
            "format IN ('Hardcover', 'Paperback')",
            name="ck_books_format",
        ),
        CheckConstraint(
            "status IN ('owned', 'wanted')",
            name="ck_books_status",
        ),
        CheckConstraint(
            "status = 'wanted' OR format IS NOT NULL",
            name="ck_books_owned_fields",
        ),
        CheckConstraint(
            "status = 'owned' OR finished_reading IS NULL",
            name="ck_books_wanted_fields",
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
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ItemStatus.OWNED.value,
        server_default=ItemStatus.OWNED.value,
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    edition: Mapped[str | None] = mapped_column(String(100), nullable=True)
    format: Mapped[str | None] = mapped_column(String(20), nullable=True)
    finished_reading: Mapped[date | None] = mapped_column(Date, nullable=True)
