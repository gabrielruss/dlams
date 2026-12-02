"""Add books and authors, and allow the book collection type

Revision ID: c5e8b2f7d913
Revises: a3d9f61c2b84
Create Date: 2026-12-02

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "c5e8b2f7d913"
down_revision: str | Sequence[str] | None = "a3d9f61c2b84"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint("ck_collections_type", "collections", type_="check")
    op.create_check_constraint(
        "ck_collections_type",
        "collections",
        "type IN ('video_game', 'book')",
    )

    op.create_table(
        "authors",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_authors_id"), "authors", ["id"])
    op.create_index(op.f("ix_authors_user_id"), "authors", ["user_id"])
    op.create_index(
        "uq_authors_user_name_lower",
        "authors",
        ["user_id", sa.text("lower(name)")],
        unique=True,
    )

    op.create_table(
        "books",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("collection_id", sa.Integer(), nullable=False),
        sa.Column("author_id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("edition", sa.String(length=100), nullable=True),
        sa.Column("format", sa.String(length=20), nullable=False),
        sa.Column("finished_reading", sa.Date(), nullable=True),
        sa.CheckConstraint(
            "format IN ('Hardcover', 'Paperback')",
            name="ck_books_format",
        ),
        sa.ForeignKeyConstraint(
            ["collection_id"], ["collections.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["author_id"], ["authors.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_books_id"), "books", ["id"])
    op.create_index(op.f("ix_books_collection_id"), "books", ["collection_id"])
    op.create_index(op.f("ix_books_author_id"), "books", ["author_id"])


def downgrade() -> None:
    op.drop_table("books")
    op.drop_table("authors")
    op.execute("DELETE FROM collections WHERE type = 'book'")
    op.drop_constraint("ck_collections_type", "collections", type_="check")
    op.create_check_constraint(
        "ck_collections_type",
        "collections",
        "type IN ('video_game')",
    )
