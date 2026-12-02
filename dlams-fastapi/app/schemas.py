from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, StringConstraints


class RequestSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")


RequiredText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


def _trim_blank_to_none(value: object) -> object:
    if isinstance(value, str):
        return value.strip() or None
    return value


BlankToNone = BeforeValidator(_trim_blank_to_none)
