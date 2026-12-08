"""Video-game and console inventory models."""

from datetime import date
from enum import Enum

from sqlalchemy import (
    CheckConstraint,
    Date,
    ForeignKey,
    Index,
    String,
    false,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.models.collection import ItemStatus


class VideoGameCondition(str, Enum):
    """Condition choices for games and physical console records."""

    LOOSE = "Loose"
    CIB = "CIB"
    NEW = "New"
    ITEM_AND_BOX = "Item & Box"


class ConsoleLabel(Base):
    """A platform name (for example Xbox 360) owned by a user.

    Labels belong to the collection owner and are reused across that owner's
    collections. Only owners write, so no other user can attach to a label.
    """

    __tablename__ = "console_labels"
    __table_args__ = (
        Index(
            "uq_console_labels_user_name_lower",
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
    name: Mapped[str] = mapped_column(String(100), nullable=False)


class Console(Base):
    """One physical console in a collection, owned or wanted."""

    __tablename__ = "consoles"
    __table_args__ = (
        CheckConstraint(
            "condition IN ('Loose', 'CIB', 'New', 'Item & Box')",
            name="ck_consoles_condition",
        ),
        CheckConstraint(
            "status IN ('owned', 'wanted')",
            name="ck_consoles_status",
        ),
        CheckConstraint(
            "status = 'wanted' OR condition IS NOT NULL",
            name="ck_consoles_owned_fields",
        ),
        CheckConstraint(
            "status = 'owned' OR condition IS NULL",
            name="ck_consoles_wanted_fields",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    console_label_id: Mapped[int] = mapped_column(
        ForeignKey("console_labels.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ItemStatus.OWNED.value,
        server_default=ItemStatus.OWNED.value,
    )
    edition: Mapped[str | None] = mapped_column(String(100), nullable=True)
    condition: Mapped[str | None] = mapped_column(String(20), nullable=True)


class Game(Base):
    """One game in a collection, owned or wanted, with its console label."""

    __tablename__ = "games"
    __table_args__ = (
        CheckConstraint(
            "condition IN ('Loose', 'CIB', 'New', 'Item & Box')",
            name="ck_games_condition",
        ),
        CheckConstraint(
            "status IN ('owned', 'wanted')",
            name="ck_games_status",
        ),
        CheckConstraint(
            "status = 'wanted' OR condition IS NOT NULL",
            name="ck_games_owned_fields",
        ),
        CheckConstraint(
            "status = 'owned' OR "
            "(condition IS NULL AND last_played IS NULL AND NOT completed)",
            name="ck_games_wanted_fields",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    collection_id: Mapped[int] = mapped_column(
        ForeignKey("collections.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    console_label_id: Mapped[int] = mapped_column(
        ForeignKey("console_labels.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default=ItemStatus.OWNED.value,
        server_default=ItemStatus.OWNED.value,
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    condition: Mapped[str | None] = mapped_column(String(20), nullable=True)
    last_played: Mapped[date | None] = mapped_column(Date, nullable=True)
    completed: Mapped[bool] = mapped_column(
        nullable=False,
        default=False,
        server_default=false(),
    )
