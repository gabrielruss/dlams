from collections.abc import Sequence

from sqlalchemy import delete, exists, select
from sqlalchemy.orm import Session

from app.collections.item_counts import (
    CountsByCollectionAndStatus,
    count_by_collection_and_status,
)
from app.collections.schemas import ItemType
from app.collections.video_games.label_routes import get_or_create_label
from app.models import Console, ConsoleLabel, Game


def copy_video_game_collection(
    db: Session,
    source_id: int,
    copy_id: int,
    owner_id: int,
) -> None:
    consoles = db.execute(
        select(Console, ConsoleLabel.name)
        .join(ConsoleLabel, ConsoleLabel.id == Console.console_label_id)
        .where(Console.collection_id == source_id)
        .order_by(Console.id)
    ).all()
    for console, label_name in consoles:
        label = get_or_create_label(db, owner_id, label_name)
        db.add(
            Console(
                collection_id=copy_id,
                console_label_id=label.id,
                status=console.status,
                edition=console.edition,
                condition=console.condition,
            )
        )

    games = db.execute(
        select(Game, ConsoleLabel.name)
        .join(ConsoleLabel, ConsoleLabel.id == Game.console_label_id)
        .where(Game.collection_id == source_id)
        .order_by(Game.id)
    ).all()
    for game, label_name in games:
        label = get_or_create_label(db, owner_id, label_name)
        db.add(
            Game(
                collection_id=copy_id,
                console_label_id=label.id,
                status=game.status,
                name=game.name,
                condition=game.condition,
                last_played=game.last_played,
                completed=game.completed,
            )
        )


def delete_video_game_items(db: Session, collection_ids: Sequence[int]) -> None:
    label_ids = set(
        db.scalars(
            select(Console.console_label_id).where(
                Console.collection_id.in_(collection_ids)
            )
        ).all()
    ) | set(
        db.scalars(
            select(Game.console_label_id).where(Game.collection_id.in_(collection_ids))
        ).all()
    )
    db.execute(delete(Game).where(Game.collection_id.in_(collection_ids)))
    db.execute(delete(Console).where(Console.collection_id.in_(collection_ids)))
    if label_ids:
        db.execute(
            delete(ConsoleLabel).where(
                ConsoleLabel.id.in_(label_ids),
                ~exists().where(Console.console_label_id == ConsoleLabel.id),
                ~exists().where(Game.console_label_id == ConsoleLabel.id),
            )
        )


def count_video_game_items(
    db: Session, collection_ids: Sequence[int]
) -> dict[ItemType, CountsByCollectionAndStatus]:
    return {
        ItemType.GAME: count_by_collection_and_status(db, Game, collection_ids),
        ItemType.CONSOLE: count_by_collection_and_status(db, Console, collection_ids),
    }
