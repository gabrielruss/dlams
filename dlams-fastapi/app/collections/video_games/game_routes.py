from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.sandbox import check_item_limit
from app.collections.collection_types import require_collection_type
from app.collections.permissions import ReadableCollectionDep, WritableCollectionDep
from app.collections.video_games.label_routes import (
    delete_label_if_unused,
    get_label,
    get_or_create_label,
)
from app.collections.video_games.schemas import (
    GameCreate,
    GameListResponse,
    GameResponse,
    GameUpdate,
)
from app.models import (
    Collection,
    CollectionType,
    ConsoleLabel,
    Game,
    ItemStatus,
    VideoGameCondition,
)
from app.utils import DbSessionDep

games_router = APIRouter(prefix="/collections/{collection_id}", tags=["video games"])


def _game_response(game: Game, label: ConsoleLabel) -> GameResponse:
    return GameResponse(
        id=game.id,
        status=ItemStatus(game.status),
        name=game.name,
        condition=VideoGameCondition(game.condition) if game.condition else None,
        console_label_id=label.id,
        console_label=label.name,
        last_played=game.last_played,
        completed=game.completed,
    )


def _get_collection_game(db: Session, collection: Collection, game_id: int) -> Game:
    game = db.scalar(
        select(Game).where(Game.id == game_id, Game.collection_id == collection.id)
    )
    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Game not found",
        )
    return game


def collection_games(db: Session, collection_id: int) -> list[GameResponse]:
    rows = db.execute(
        select(Game, ConsoleLabel)
        .join(ConsoleLabel, ConsoleLabel.id == Game.console_label_id)
        .where(Game.collection_id == collection_id)
        .order_by(Game.id)
    ).all()
    return [_game_response(game, label) for game, label in rows]


@games_router.post(
    "/games",
    status_code=status.HTTP_201_CREATED,
)
def create_game(
    request: GameCreate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> GameResponse:
    require_collection_type(collection, CollectionType.VIDEO_GAME)
    check_item_limit(db, collection)
    label = get_or_create_label(db, collection.owner_id, request.console_label)

    game = Game(
        collection_id=collection.id,
        console_label_id=label.id,
        status=request.status.value,
        name=request.name,
        condition=request.condition.value if request.condition else None,
        last_played=request.last_played,
        completed=request.completed,
    )
    db.add(game)
    db.commit()
    db.refresh(game)
    return _game_response(game, label)


@games_router.get("/games")
def list_games(
    collection: ReadableCollectionDep,
    db: DbSessionDep,
) -> GameListResponse:
    return GameListResponse(games=collection_games(db, collection.id))


@games_router.put("/games/{game_id}")
def update_game(
    game_id: int,
    request: GameUpdate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> GameResponse:
    game = _get_collection_game(db, collection, game_id)
    old_label_id = game.console_label_id
    label = get_or_create_label(db, collection.owner_id, request.console_label)
    game.status = request.status.value
    game.name = request.name
    game.condition = request.condition.value if request.condition else None
    game.console_label_id = label.id
    game.last_played = request.last_played
    game.completed = request.completed
    if label.id != old_label_id:
        db.flush()
        delete_label_if_unused(db, get_label(db, old_label_id))
    db.commit()
    db.refresh(game)
    return _game_response(game, label)


@games_router.delete("/games/{game_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_game(
    game_id: int,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> Response:
    game = _get_collection_game(db, collection, game_id)
    label = get_label(db, game.console_label_id)
    db.delete(game)
    db.flush()
    delete_label_if_unused(db, label)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
