"""How many items of each type are in the collections a user can read."""

from fastapi import APIRouter
from sqlalchemy import or_, select

from app.auth.utils import CurrentUserDep
from app.collections.collection_types import collection_type_functions
from app.collections.schemas import (
    CollectionItemCounts,
    CollectionItemCountsListResponse,
    ItemCount,
)
from app.models import Collection, CollectionGrant, CollectionType, ItemStatus
from app.utils import DbSessionDep

item_counts_router = APIRouter(prefix="/collections", tags=["collections"])


@item_counts_router.get("/item-counts")
def list_collection_item_counts(
    db: DbSessionDep,
    current_user: CurrentUserDep,
) -> CollectionItemCountsListResponse:
    shared_collection_ids = select(CollectionGrant.collection_id).where(
        CollectionGrant.user_id == current_user.id
    )
    collections = db.execute(
        select(Collection.id, Collection.type)
        .where(
            or_(
                Collection.owner_id == current_user.id,
                Collection.id.in_(shared_collection_ids),
            )
        )
        .order_by(Collection.id)
    ).all()

    counts_by_collection: dict[int, list[ItemCount]] = {}
    for collection_type in CollectionType:
        collection_ids = [
            collection.id
            for collection in collections
            if collection.type == collection_type.value
        ]
        if not collection_ids:
            continue
        type_functions = collection_type_functions[collection_type]
        counts = type_functions.count_items(db, collection_ids)
        for collection_id in collection_ids:
            counts_by_collection[collection_id] = [
                ItemCount(
                    type=item_type,
                    count=item_counts.get((collection_id, ItemStatus.OWNED), 0),
                    wanted_count=item_counts.get((collection_id, ItemStatus.WANTED), 0),
                )
                for item_type, item_counts in counts.items()
            ]

    return CollectionItemCountsListResponse(
        collections=[
            CollectionItemCounts(
                collection_id=collection.id,
                counts=counts_by_collection[collection.id],
            )
            for collection in collections
        ]
    )
