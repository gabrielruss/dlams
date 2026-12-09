from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Book, Console, Game, ItemStatus

CountsByCollectionAndStatus = dict[tuple[int, ItemStatus], int]


def count_by_collection_and_status(
    db: Session,
    item_model: type[Console] | type[Game] | type[Book],
    collection_ids: Sequence[int],
) -> CountsByCollectionAndStatus:
    rows = db.execute(
        select(item_model.collection_id, item_model.status, func.count())
        .where(item_model.collection_id.in_(collection_ids))
        .group_by(item_model.collection_id, item_model.status)
    ).tuples()
    return {
        (collection_id, ItemStatus(status)): count
        for collection_id, status, count in rows
    }
