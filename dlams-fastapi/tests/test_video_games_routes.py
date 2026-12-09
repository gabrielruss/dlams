import os
import unittest
from datetime import UTC, datetime, timedelta

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.collections.video_games.console_routes import (
    create_console,
    delete_console,
    list_consoles,
    update_console,
)
from app.collections.video_games.game_routes import (
    create_game,
    delete_game,
    list_games,
    update_game,
)
from app.collections.video_games.label_routes import list_console_labels
from app.collections.video_games.schemas import (
    ConsoleCreate,
    ConsoleUpdate,
    GameCreate,
    GameUpdate,
)
from app.db import Base
from app.models import Collection, Console, ConsoleLabel, Game, ItemStatus, User
from app.models.video_games import VideoGameCondition


class VideoGamesRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.owner = User(username="owner", hashed_password="hash")
        self.db.add(self.owner)
        self.db.flush()
        self.collection = Collection(owner_id=self.owner.id, name="Games")
        self.db.add(self.collection)
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def add_console(self, edition: str | None = None):
        return create_console(
            ConsoleCreate(
                label="Xbox 360",
                edition=edition,
                condition=VideoGameCondition.CIB,
            ),
            self.collection,
            self.db,
        )

    def add_game(self, console_label: str = "Xbox 360", name: str = "Example game"):
        return create_game(
            GameCreate(
                name=name,
                condition=VideoGameCondition.LOOSE,
                console_label=console_label,
            ),
            self.collection,
            self.db,
        )

    def test_shared_console_label_reports_unique_game_count(self) -> None:
        first_console = self.add_console("Original white")
        self.add_console("Star Wars edition")
        game = self.add_game()

        labels = list_console_labels(self.db, self.owner)

        self.assertEqual([label.name for label in labels.labels], ["Xbox 360"])
        console_count = (
            self.db.query(Console)
            .filter_by(console_label_id=first_console.console_label_id)
            .count()
        )
        self.assertEqual(console_count, 2)
        self.assertEqual(game.console_label_id, first_console.console_label_id)

    def test_game_can_create_its_own_console_label(self) -> None:
        game = self.add_game("PS2")

        self.assertEqual(game.console_label, "PS2")
        stored = self.db.query(Game).one()
        self.assertEqual(stored.collection_id, self.collection.id)
        self.assertEqual(self.db.query(Console).count(), 0)
        labels = list_console_labels(self.db, self.owner).labels
        self.assertEqual([label.name for label in labels], ["PS2"])
        listed = list_games(self.collection, self.db).games
        self.assertEqual([item.id for item in listed], [game.id])

    def test_console_label_is_reused_ignoring_case_and_spaces(self) -> None:
        console = self.add_console()
        game = self.add_game("  xbox 360 ")

        self.assertEqual(game.console_label_id, console.console_label_id)
        self.assertEqual(game.console_label, "Xbox 360")
        self.assertEqual(self.db.query(ConsoleLabel).count(), 1)

    def test_changing_only_the_case_of_a_console_label_renames_it(self) -> None:
        console = self.add_console()
        game = self.add_game()

        updated = update_console(
            console.id,
            ConsoleUpdate(
                status=ItemStatus.OWNED,
                label="xbox 360",
                edition=None,
                condition=VideoGameCondition.CIB,
            ),
            self.collection,
            self.db,
        )

        self.assertEqual(updated.label, "xbox 360")
        self.assertEqual(updated.console_label_id, console.console_label_id)
        self.assertEqual(self.db.query(ConsoleLabel).count(), 1)
        listed = list_games(self.collection, self.db).games
        self.assertEqual([item.id for item in listed], [game.id])
        self.assertEqual(listed[0].console_label, "xbox 360")

    def test_consoles_and_games_are_refused_in_a_book_collection(self) -> None:
        self.collection.type = "book"
        self.db.commit()

        for add_item in (self.add_console, self.add_game):
            with self.subTest(add_item=add_item.__name__):
                with self.assertRaises(HTTPException) as raised:
                    add_item()
                self.assertEqual(raised.exception.status_code, 409)
        for model in (Console, Game, ConsoleLabel):
            self.assertEqual(self.db.query(model).count(), 0)

    def test_blank_text_is_rejected(self) -> None:
        console = {"status": "owned", "label": "PS2", "condition": "CIB"}
        game = {
            "status": "owned",
            "name": "Game",
            "condition": "CIB",
            "console_label": "PS2",
            "completed": False,
        }
        for schema, body, field in (
            (ConsoleCreate, console, "label"),
            (ConsoleUpdate, console, "label"),
            (GameCreate, game, "name"),
            (GameUpdate, game, "name"),
            (GameCreate, game, "console_label"),
            (GameUpdate, game, "console_label"),
        ):
            for value in ("", "   "):
                with self.subTest(schema=schema.__name__, field=field, value=value):
                    with self.assertRaises(ValidationError) as raised:
                        schema.model_validate({**body, field: value})
                    error = raised.exception.errors()[0]
                    self.assertEqual(error["type"], "string_too_short")
                    self.assertEqual(error["loc"], (field,))

    def test_console_edition_is_trimmed_and_blank_is_none(self) -> None:
        for schema in (ConsoleCreate, ConsoleUpdate):
            for value, expected in ((" White ", "White"), ("  ", None), (None, None)):
                with self.subTest(schema=schema.__name__, value=value):
                    request = schema.model_validate(
                        {
                            "status": "owned",
                            "label": "PS2",
                            "edition": value,
                            "condition": "CIB",
                        }
                    )
                    self.assertEqual(request.edition, expected)

    def test_last_played_cannot_be_in_the_future(self) -> None:
        today = datetime.now(UTC).date()
        for schema in (GameCreate, GameUpdate):
            with self.subTest(schema=schema.__name__):
                with self.assertRaises(ValidationError):
                    schema(
                        status=ItemStatus.OWNED,
                        name="Game",
                        condition=VideoGameCondition.LOOSE,
                        console_label="Xbox 360",
                        last_played=today + timedelta(days=1),
                        completed=False,
                    )
                game = schema(
                    status=ItemStatus.OWNED,
                    name="Game",
                    condition=VideoGameCondition.LOOSE,
                    console_label="Xbox 360",
                    last_played=today,
                    completed=False,
                )
                self.assertEqual(game.last_played, today)

    def test_labels_are_reused_across_the_owners_collections(self) -> None:
        other = Collection(owner_id=self.collection.owner_id, name="Other")
        self.db.add(other)
        self.db.commit()
        first = self.add_game("PS2")
        second = create_game(
            GameCreate(
                name="Elsewhere",
                condition=VideoGameCondition.NEW,
                console_label="ps2",
            ),
            other,
            self.db,
        )

        self.assertEqual(self.db.query(ConsoleLabel).count(), 1)
        self.assertEqual(first.console_label_id, second.console_label_id)
        self.assertEqual(len(list_games(self.collection, self.db).games), 1)
        self.assertEqual(len(list_games(other, self.db).games), 1)

    def test_a_label_stays_while_another_collection_still_uses_it(self) -> None:
        other = Collection(owner_id=self.collection.owner_id, name="Other")
        self.db.add(other)
        self.db.commit()
        first = self.add_game("PS2")
        create_game(
            GameCreate(
                name="Elsewhere",
                condition=VideoGameCondition.NEW,
                console_label="PS2",
            ),
            other,
            self.db,
        )

        delete_game(first.id, self.collection, self.db)

        self.assertEqual(self.db.query(ConsoleLabel).count(), 1)

    def test_label_list_only_includes_the_signed_in_users_labels(self) -> None:
        stranger = User(username="stranger", hashed_password="hash")
        self.db.add(stranger)
        self.db.commit()
        self.add_game("PS2")

        self.assertEqual(
            [label.name for label in list_console_labels(self.db, self.owner).labels],
            ["PS2"],
        )
        self.assertEqual(list_console_labels(self.db, stranger).labels, [])

    def test_changing_a_games_console_drops_the_unused_old_label(self) -> None:
        game = self.add_game("PS2")

        updated = update_game(
            game.id,
            GameUpdate(
                status=ItemStatus.OWNED,
                name="Example game",
                condition=VideoGameCondition.LOOSE,
                console_label="PS3",
                completed=False,
            ),
            self.collection,
            self.db,
        )

        self.assertEqual(updated.console_label, "PS3")
        names = [label.name for label in self.db.query(ConsoleLabel).all()]
        self.assertEqual(names, ["PS3"])

    def test_deleting_a_game_drops_its_label_only_when_unused(self) -> None:
        self.add_console()
        kept = self.add_game("Xbox 360")
        removed = self.add_game("PS2")

        delete_game(removed.id, self.collection, self.db)
        names = sorted(label.name for label in self.db.query(ConsoleLabel).all())
        self.assertEqual(names, ["Xbox 360"])

        delete_game(kept.id, self.collection, self.db)
        names = sorted(label.name for label in self.db.query(ConsoleLabel).all())
        self.assertEqual(names, ["Xbox 360"])  # a console still uses it

    def test_last_console_can_be_deleted_while_games_use_its_label(self) -> None:
        console = self.add_console()
        self.add_game()

        delete_console(console.id, self.collection, self.db)

        self.assertEqual(self.db.query(Console).count(), 0)
        self.assertEqual(self.db.query(Game).count(), 1)
        labels = list_console_labels(self.db, self.owner).labels
        self.assertEqual([label.name for label in labels], ["Xbox 360"])

    def test_relabelling_a_console_keeps_a_label_games_still_use(self) -> None:
        console = self.add_console()
        self.add_game()

        update_console(
            console.id,
            ConsoleUpdate(
                status=ItemStatus.OWNED,
                label="Xbox",
                condition=VideoGameCondition.CIB,
            ),
            self.collection,
            self.db,
        )

        names = sorted(label.name for label in self.db.query(ConsoleLabel).all())
        self.assertEqual(names, ["Xbox", "Xbox 360"])

    def test_one_edition_can_be_deleted_and_last_can_follow_game_deletion(self) -> None:
        first_console = self.add_console("Original white")
        second_console = self.add_console("Star Wars edition")
        game = self.add_game()

        delete_console(first_console.id, self.collection, self.db)
        self.assertEqual(self.db.query(Console).count(), 1)

        delete_game(game.id, self.collection, self.db)
        delete_console(second_console.id, self.collection, self.db)

        self.assertEqual(self.db.query(Console).count(), 0)
        self.assertEqual(list_console_labels(self.db, self.owner).labels, [])

    def test_a_wanted_console_and_game_have_no_owned_fields(self) -> None:
        create_console(
            ConsoleCreate(status=ItemStatus.WANTED, label="Dreamcast"),
            self.collection,
            self.db,
        )
        create_game(
            GameCreate(
                status=ItemStatus.WANTED, name="Shenmue", console_label="Dreamcast"
            ),
            self.collection,
            self.db,
        )

        console = list_consoles(self.collection, self.db).consoles[0]
        game = list_games(self.collection, self.db).games[0]
        self.assertEqual(console.status, ItemStatus.WANTED)
        self.assertIsNone(console.condition)
        self.assertEqual(game.status, ItemStatus.WANTED)
        self.assertIsNone(game.condition)
        self.assertIsNone(game.last_played)
        self.assertFalse(game.completed)

    def test_got_it_makes_a_wanted_game_owned_and_keeps_its_id(self) -> None:
        wanted = create_game(
            GameCreate(
                status=ItemStatus.WANTED, name="Shenmue", console_label="Dreamcast"
            ),
            self.collection,
            self.db,
        )

        owned = update_game(
            wanted.id,
            GameUpdate(
                status=ItemStatus.OWNED,
                name="Shenmue",
                console_label="Dreamcast",
                condition=VideoGameCondition.CIB,
                completed=True,
            ),
            self.collection,
            self.db,
        )

        self.assertEqual(owned.id, wanted.id)
        self.assertEqual(owned.status, ItemStatus.OWNED)
        self.assertEqual(owned.condition, VideoGameCondition.CIB)
        self.assertTrue(owned.completed)

    def test_condition_is_required_when_owned_and_refused_when_wanted(self) -> None:
        console = {"status": "owned", "label": "PS2"}
        game = {"status": "owned", "name": "Game", "console_label": "PS2"}
        today = datetime.now(UTC).date().isoformat()
        for schema, body, field, error_type in (
            (ConsoleCreate, console, "condition", "missing"),
            (ConsoleUpdate, console, "condition", "missing"),
            (GameCreate, game, "condition", "missing"),
            (GameUpdate, game, "condition", "missing"),
            (
                ConsoleCreate,
                {**console, "status": "wanted", "condition": "CIB"},
                "condition",
                "value_error",
            ),
            (
                GameUpdate,
                {**game, "status": "wanted", "condition": "CIB"},
                "condition",
                "value_error",
            ),
            (
                GameCreate,
                {**game, "status": "wanted", "last_played": today},
                "last_played",
                "value_error",
            ),
            (
                GameUpdate,
                {**game, "status": "wanted", "completed": True},
                "completed",
                "value_error",
            ),
        ):
            with self.subTest(schema=schema.__name__, body=body):
                with self.assertRaises(ValidationError) as raised:
                    schema.model_validate(body)
                error = raised.exception.errors()[0]
                self.assertEqual(error["type"], error_type)
                self.assertEqual(error["loc"], (field,))

    def test_the_database_refuses_owned_fields_on_a_wanted_game(self) -> None:
        label = ConsoleLabel(user_id=self.owner.id, name="PS2")
        self.db.add(label)
        self.db.commit()
        for fields in (
            {"status": "wanted", "condition": "CIB"},
            {"status": "wanted", "completed": True},
            {"status": "owned"},
        ):
            with self.subTest(fields=fields):
                self.db.add(
                    Game(
                        collection_id=self.collection.id,
                        console_label_id=label.id,
                        name="Game",
                        **fields,
                    )
                )
                with self.assertRaises(IntegrityError):
                    self.db.flush()
                self.db.rollback()


if __name__ == "__main__":
    unittest.main()
