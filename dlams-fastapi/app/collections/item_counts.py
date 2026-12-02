from collections.abc import Sequence

from sqlalchemy import func, select
from sqlalchemy.orm import InstrumentedAttribute, Session


def count_by_collection(
    db: Session,
    collection_id_column: InstrumentedAttribute[int],
    collection_ids: Sequence[int],
) -> dict[int, int]:
    return dict(
        db.execute(
            select(collection_id_column, func.count())
            .where(collection_id_column.in_(collection_ids))
            .group_by(collection_id_column)
        )
        .tuples()
        .all()
    )
