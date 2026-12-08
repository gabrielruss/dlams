import os
import unittest

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from pydantic import BaseModel, ValidationError

from app.auth.schemas import (
    AdminPasswordReset,
    AdminUserRoleUpdate,
    LoginRequest,
    RegisterRequest,
)
from app.collections.books.schemas import BookCreate, BookUpdate
from app.collections.schemas import (
    CollectionCreate,
    CollectionUpdate,
    GrantCreate,
    LinkCreate,
)
from app.collections.video_games.schemas import (
    ConsoleCreate,
    ConsoleUpdate,
    GameCreate,
    GameUpdate,
)
from app.models import ItemStatus
from app.schemas import RequestSchema

console_body = {
    "status": "owned",
    "label": "SNES",
    "edition": None,
    "condition": "Loose",
}
game_body = {
    "status": "owned",
    "name": "Chrono Trigger",
    "condition": "CIB",
    "console_label": "SNES",
    "last_played": None,
    "completed": False,
}

book_body = {
    "status": "owned",
    "title": "Dune",
    "author": "Frank Herbert",
    "edition": None,
    "format": "Paperback",
    "finished_reading": None,
}

wanted_console_body = {"status": "wanted", "label": "SNES", "edition": None}
wanted_game_body = {
    "status": "wanted",
    "name": "Chrono Trigger",
    "console_label": "SNES",
}
wanted_book_body = {
    "status": "wanted",
    "title": "Dune",
    "author": "Frank Herbert",
    "edition": None,
    "format": None,
}

valid_request_bodies: list[tuple[type[BaseModel], dict]] = [
    (LoginRequest, {"username": "test-user", "password": "secret"}),
    (
        RegisterRequest,
        {"username": "test-user", "password": "secret", "invitation_code": "code"},
    ),
    (AdminUserRoleUpdate, {"role": "user"}),
    (AdminPasswordReset, {"password": "secret"}),
    (CollectionCreate, {"name": "Shelf", "type": "video_game"}),
    (CollectionUpdate, {"name": "Shelf"}),
    (GrantCreate, {"username": "member"}),
    (LinkCreate, {"name": None}),
    (ConsoleCreate, console_body),
    (ConsoleUpdate, console_body),
    (GameCreate, game_body),
    (GameUpdate, game_body),
    (BookCreate, book_body),
    (BookUpdate, book_body),
    (ConsoleCreate, wanted_console_body),
    (ConsoleUpdate, wanted_console_body),
    (GameCreate, wanted_game_body),
    (GameUpdate, wanted_game_body),
    (BookCreate, wanted_book_body),
    (BookUpdate, wanted_book_body),
]


class RequestSchemaTests(unittest.TestCase):
    def test_each_request_extends_request_schema(self) -> None:
        for schema, _ in valid_request_bodies:
            with self.subTest(schema=schema.__name__):
                self.assertTrue(issubclass(schema, RequestSchema))

    def test_each_request_accepts_the_body_the_ui_sends(self) -> None:
        for schema, body in valid_request_bodies:
            with self.subTest(schema=schema.__name__):
                schema.model_validate(body)

    def test_each_request_rejects_an_unknown_field(self) -> None:
        for schema, body in valid_request_bodies:
            with self.subTest(schema=schema.__name__):
                with self.assertRaises(ValidationError) as raised:
                    schema.model_validate({**body, "unexpected": "value"})
                self.assertEqual(
                    raised.exception.errors()[0]["type"], "extra_forbidden"
                )

    def test_an_update_must_say_its_status(self) -> None:
        for schema, body in (
            (ConsoleUpdate, console_body),
            (GameUpdate, game_body),
            (BookUpdate, book_body),
        ):
            with self.subTest(schema=schema.__name__):
                without_status = {
                    field: value for field, value in body.items() if field != "status"
                }
                with self.assertRaises(ValidationError) as raised:
                    schema.model_validate(without_status)
                error = raised.exception.errors()[0]
                self.assertEqual(error["type"], "missing")
                self.assertEqual(error["loc"], ("status",))

    def test_a_new_item_is_owned_unless_it_says_otherwise(self) -> None:
        for schema, body in (
            (ConsoleCreate, console_body),
            (GameCreate, game_body),
            (BookCreate, book_body),
        ):
            with self.subTest(schema=schema.__name__):
                without_status = {
                    field: value for field, value in body.items() if field != "status"
                }
                self.assertEqual(
                    schema.model_validate(without_status).status, ItemStatus.OWNED
                )


if __name__ == "__main__":
    unittest.main()
