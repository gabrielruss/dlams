"""Add an owned or wanted status to consoles, games, and books

Revision ID: d3a7f2c8e156
Revises: c5e8b2f7d913
Create Date: 2026-12-05

"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "d3a7f2c8e156"
down_revision: str | Sequence[str] | None = "c5e8b2f7d913"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

owned_only_column = {
    "consoles": "condition",
    "games": "condition",
    "books": "format",
}

wanted_fields_rule = {
    "consoles": "status = 'owned' OR condition IS NULL",
    "games": (
        "status = 'owned' OR "
        "(condition IS NULL AND last_played IS NULL AND NOT completed)"
    ),
    "books": "status = 'owned' OR finished_reading IS NULL",
}


def upgrade() -> None:
    for table, column in owned_only_column.items():
        op.add_column(
            table,
            sa.Column(
                "status",
                sa.String(length=20),
                nullable=False,
                server_default="owned",
            ),
        )
        op.alter_column(
            table, column, existing_type=sa.String(length=20), nullable=True
        )
        op.create_check_constraint(
            f"ck_{table}_status", table, "status IN ('owned', 'wanted')"
        )
        op.create_check_constraint(
            f"ck_{table}_owned_fields",
            table,
            f"status = 'wanted' OR {column} IS NOT NULL",
        )
        op.create_check_constraint(
            f"ck_{table}_wanted_fields", table, wanted_fields_rule[table]
        )


def downgrade() -> None:
    for table, column in owned_only_column.items():
        op.execute(f"DELETE FROM {table} WHERE status = 'wanted'")
        op.drop_constraint(f"ck_{table}_wanted_fields", table, type_="check")
        op.drop_constraint(f"ck_{table}_owned_fields", table, type_="check")
        op.drop_constraint(f"ck_{table}_status", table, type_="check")
        op.alter_column(
            table, column, existing_type=sa.String(length=20), nullable=False
        )
        op.drop_column(table, "status")
    op.execute(
        "DELETE FROM console_labels WHERE "
        "NOT EXISTS (SELECT 1 FROM consoles "
        "WHERE consoles.console_label_id = console_labels.id) "
        "AND NOT EXISTS (SELECT 1 FROM games "
        "WHERE games.console_label_id = console_labels.id)"
    )
    op.execute(
        "DELETE FROM authors WHERE "
        "NOT EXISTS (SELECT 1 FROM books WHERE books.author_id = authors.id)"
    )
