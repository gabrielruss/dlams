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
    ConsoleCreate,
    ConsoleListResponse,
    ConsoleResponse,
    ConsoleUpdate,
)
from app.models import (
    Collection,
    CollectionType,
    Console,
    ConsoleLabel,
    ItemStatus,
    VideoGameCondition,
)
from app.utils import DbSessionDep

consoles_router = APIRouter(prefix="/collections/{collection_id}", tags=["video games"])


def _console_response(console: Console, label: ConsoleLabel) -> ConsoleResponse:
    return ConsoleResponse(
        id=console.id,
        status=ItemStatus(console.status),
        console_label_id=label.id,
        label=label.name,
        edition=console.edition,
        condition=VideoGameCondition(console.condition) if console.condition else None,
    )


def _get_collection_console(
    db: Session, collection: Collection, console_id: int
) -> Console:
    console = db.scalar(
        select(Console).where(
            Console.id == console_id, Console.collection_id == collection.id
        )
    )
    if console is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Console not found",
        )
    return console


def collection_consoles(db: Session, collection_id: int) -> list[ConsoleResponse]:
    rows = db.execute(
        select(Console, ConsoleLabel)
        .join(ConsoleLabel, ConsoleLabel.id == Console.console_label_id)
        .where(Console.collection_id == collection_id)
        .order_by(ConsoleLabel.name, Console.id)
    ).all()
    return [_console_response(console, label) for console, label in rows]


@consoles_router.post(
    "/consoles",
    status_code=status.HTTP_201_CREATED,
)
def create_console(
    request: ConsoleCreate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> ConsoleResponse:
    require_collection_type(collection, CollectionType.VIDEO_GAME)
    check_item_limit(db, collection)
    label = get_or_create_label(db, collection.owner_id, request.label)
    console = Console(
        collection_id=collection.id,
        console_label_id=label.id,
        status=request.status.value,
        edition=request.edition,
        condition=request.condition.value if request.condition else None,
    )
    db.add(console)
    db.commit()
    db.refresh(console)
    return _console_response(console, label)


@consoles_router.get("/consoles")
def list_consoles(
    collection: ReadableCollectionDep,
    db: DbSessionDep,
) -> ConsoleListResponse:
    return ConsoleListResponse(consoles=collection_consoles(db, collection.id))


@consoles_router.put("/consoles/{console_id}")
def update_console(
    console_id: int,
    request: ConsoleUpdate,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> ConsoleResponse:
    console = _get_collection_console(db, collection, console_id)

    label = get_label(db, console.console_label_id)
    if request.label != label.name:
        new_label = get_or_create_label(db, collection.owner_id, request.label)
        if new_label.id == label.id:
            label.name = request.label
        else:
            console.console_label_id = new_label.id
            db.flush()
            delete_label_if_unused(db, label)
            label = new_label

    console.status = request.status.value
    console.edition = request.edition
    console.condition = request.condition.value if request.condition else None
    db.commit()
    db.refresh(console)
    return _console_response(console, label)


@consoles_router.delete(
    "/consoles/{console_id}", status_code=status.HTTP_204_NO_CONTENT
)
def delete_console(
    console_id: int,
    collection: WritableCollectionDep,
    db: DbSessionDep,
) -> Response:
    console = _get_collection_console(db, collection, console_id)
    label = get_label(db, console.console_label_id)
    db.delete(console)
    db.flush()
    delete_label_if_unused(db, label)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
