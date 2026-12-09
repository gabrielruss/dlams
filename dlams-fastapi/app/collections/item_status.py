"""Checks for fields that only an owned item has, against its status.

A request schema declares `status` before these fields, so the status is
already validated when they are checked.
"""

from pydantic import AfterValidator, ValidationInfo
from pydantic_core import PydanticCustomError

from app.models import ItemStatus


def _required_when_owned[T](value: T, info: ValidationInfo) -> T:
    if value is None and info.data.get("status") == ItemStatus.OWNED:
        raise PydanticCustomError("missing", "Field required")
    return value


def _refused_when_wanted[T](value: T, info: ValidationInfo) -> T:
    if value and info.data.get("status") == ItemStatus.WANTED:
        raise ValueError("Wishlist items don't have this field")
    return value


RequiredWhenOwned = AfterValidator(_required_when_owned)
RefusedWhenWanted = AfterValidator(_refused_when_wanted)
