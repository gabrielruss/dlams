"""
sandbox.py
Temporary demo accounts. Each "Try the demo" click copies the demo template
account into a sandbox account that the visitor can change freely. Sandboxes
are limited in number and size. The visitor's session lasts 30 minutes; the
account stays for 7 days so its share links keep working, unless its slot is
needed sooner.
"""

import secrets
import uuid
from datetime import UTC, datetime, timedelta

from fastapi import HTTPException, status
from sqlalchemy import case, delete, exists, func, select
from sqlalchemy.orm import Session

from app.auth.utils import ACCESS_TOKEN_EXPIRE_MINUTES, pwd_context
from app.collections.collection_types import collection_type_functions
from app.models import (
    Collection,
    CollectionLink,
    CollectionType,
    User,
    UserRole,
)

SANDBOX_SESSION = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
SANDBOX_LIFETIME = timedelta(days=7)
MAX_SANDBOXES = 10
MAX_SANDBOX_COLLECTIONS = 3
MAX_SANDBOX_ITEMS = 30


def is_sandbox(user: User) -> bool:
    """True for a temporary demo account."""
    return user.role == UserRole.SANDBOX.value


def delete_sandbox_user(db: Session, user: User) -> None:
    """Delete a sandbox account and everything it owns. The caller commits."""
    collection_ids = db.scalars(
        select(Collection.id).where(Collection.owner_id == user.id)
    ).all()
    db.execute(
        delete(CollectionLink).where(CollectionLink.collection_id.in_(collection_ids))
    )
    for type_functions in collection_type_functions.values():
        type_functions.delete_items(db, collection_ids)
    db.execute(delete(Collection).where(Collection.owner_id == user.id))
    db.execute(delete(User).where(User.id == user.id))


def delete_expired_sandboxes(db: Session) -> None:
    """Delete every sandbox older than its lifetime. The caller commits."""
    cutoff = _now() - SANDBOX_LIFETIME
    expired = db.scalars(
        select(User).where(
            User.role == UserRole.SANDBOX.value,
            User.created_at < cutoff,
        )
    ).all()
    for user in expired:
        delete_sandbox_user(db, user)


def _now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def _sandbox_user_to_replace(db: Session) -> User | None:
    """The sandbox to delete for a new one: the oldest whose session is over,
    preferring one without share links. None while every sandbox is in use."""
    has_links = exists().where(
        CollectionLink.collection_id == Collection.id,
        Collection.owner_id == User.id,
    )
    return db.scalars(
        select(User)
        .where(
            User.role == UserRole.SANDBOX.value,
            User.created_at < _now() - SANDBOX_SESSION,
        )
        .order_by(case((has_links, 1), else_=0), User.created_at, User.id)
    ).first()


def _copy_template(db: Session, template: User, sandbox_user: User) -> None:
    collections = db.scalars(
        select(Collection)
        .where(Collection.owner_id == template.id)
        .order_by(Collection.id)
    ).all()
    for collection in collections:
        copy = Collection(
            owner_id=sandbox_user.id,
            name=collection.name,
            type=collection.type,
        )
        db.add(copy)
        db.flush()

        type_functions = collection_type_functions[CollectionType(collection.type)]
        type_functions.copy_collection(db, collection.id, copy.id, sandbox_user.id)


def create_sandbox_user(db: Session) -> User:
    """Copy the demo template into a new sandbox account."""
    delete_expired_sandboxes(db)
    db.commit()

    active = (
        db.scalar(
            select(func.count())
            .select_from(User)
            .where(User.role == UserRole.SANDBOX.value)
        )
        or 0
    )
    if active >= MAX_SANDBOXES:
        replaced = _sandbox_user_to_replace(db)
        if replaced is None:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="The demo is busy. Try again in a few minutes.",
            )
        delete_sandbox_user(db, replaced)
        db.commit()

    template = db.scalars(
        select(User)
        .where(User.role == UserRole.TEMPLATE.value, User.is_active.is_(True))
        .order_by(User.id)
    ).first()
    if template is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The demo is not available right now.",
        )

    sandbox_user = User(
        username=f"sandbox-{secrets.token_hex(4)}",
        hashed_password=pwd_context.hash(uuid.uuid4().hex),
        role=UserRole.SANDBOX.value,
    )
    db.add(sandbox_user)
    db.flush()
    _copy_template(db, template, sandbox_user)
    db.commit()
    db.refresh(sandbox_user)
    return sandbox_user


def check_collection_limit(db: Session, user: User) -> None:
    """Refuse a new collection once a sandbox has reached its limit."""
    if not is_sandbox(user):
        return
    count = (
        db.scalar(
            select(func.count())
            .select_from(Collection)
            .where(Collection.owner_id == user.id)
        )
        or 0
    )
    if count >= MAX_SANDBOX_COLLECTIONS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Demo accounts can have up to {MAX_SANDBOX_COLLECTIONS} collections",
        )


def check_item_limit(db: Session, collection: Collection) -> None:
    """Refuse a new item once a sandbox has reached its limit."""
    owner = db.get(User, collection.owner_id)
    if owner is None or not is_sandbox(owner):
        return
    collection_ids = db.scalars(
        select(Collection.id).where(Collection.owner_id == owner.id)
    ).all()
    item_count = sum(
        sum(item_counts.values())
        for type_functions in collection_type_functions.values()
        for item_counts in type_functions.count_items(db, collection_ids).values()
    )
    if item_count >= MAX_SANDBOX_ITEMS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Demo accounts can have up to {MAX_SANDBOX_ITEMS} items",
        )


def reject_sandbox_sharing(user: User) -> None:
    """Sandbox accounts cannot share or see sharing."""
    if is_sandbox(user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Demo accounts cannot share collections",
        )
