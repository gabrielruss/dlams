import os
import unittest

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from fastapi.routing import APIRoute
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

from app.auth.utils import get_current_user
from app.collections.item_count_routes import list_collection_item_counts
from app.db import Base
from app.main import app
from app.models import (
    Author,
    Book,
    Collection,
    CollectionGrant,
    Console,
    ConsoleLabel,
    Game,
    User,
)


class CollectionItemCountTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.user = User(username="test-user", hashed_password="hash")
        self.other = User(username="other-user", hashed_password="hash")
        self.db.add_all([self.user, self.other])
        self.db.flush()
        self.label = ConsoleLabel(user_id=self.user.id, name="Xbox 360")
        self.author = Author(user_id=self.user.id, name="Frank Herbert")
        self.db.add_all([self.label, self.author])
        self.db.flush()
        self.games = self.add_collection(self.user, "video_game")
        self.library = self.add_collection(self.user, "book")
        self.add_games(self.games, 2)
        self.add_books(self.library, 3)
        self.db.add(
            Console(
                collection_id=self.games.id,
                console_label_id=self.label.id,
                condition="CIB",
            )
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def add_collection(self, owner: User, collection_type: str) -> Collection:
        collection = Collection(owner_id=owner.id, name="Shelf", type=collection_type)
        self.db.add(collection)
        self.db.flush()
        return collection

    def add_games(self, collection: Collection, count: int) -> None:
        self.db.add_all(
            Game(
                collection_id=collection.id,
                console_label_id=self.label.id,
                name=f"Game {number}",
                condition="CIB",
            )
            for number in range(count)
        )

    def add_books(self, collection: Collection, count: int) -> None:
        self.db.add_all(
            Book(
                collection_id=collection.id,
                author_id=self.author.id,
                title=f"Book {number}",
                format="Paperback",
            )
            for number in range(count)
        )

    def counts(self, user: User) -> dict[int, dict[str, int]]:
        response = list_collection_item_counts(self.db, user)
        return {
            collection.collection_id: {
                item.type.value: item.count for item in collection.counts
            }
            for collection in response.collections
        }

    def test_counts_each_collections_own_item_types(self) -> None:
        self.assertEqual(
            self.counts(self.user),
            {
                self.games.id: {"console": 1, "game": 2},
                self.library.id: {"book": 3},
            },
        )

    def test_an_empty_collection_has_zeros(self) -> None:
        games = self.add_collection(self.other, "video_game")
        library = self.add_collection(self.other, "book")

        self.assertEqual(
            self.counts(self.other),
            {games.id: {"console": 0, "game": 0}, library.id: {"book": 0}},
        )

    def test_includes_granted_collections_and_no_others(self) -> None:
        self.db.add(
            CollectionGrant(collection_id=self.library.id, user_id=self.other.id)
        )
        self.db.commit()

        self.assertEqual(self.counts(self.other), {self.library.id: {"book": 3}})

    def test_wanted_items_are_counted_apart_from_owned_items(self) -> None:
        self.db.add_all(
            [
                Game(
                    collection_id=self.games.id,
                    console_label_id=self.label.id,
                    name="Wanted game",
                    status="wanted",
                ),
                Book(
                    collection_id=self.library.id,
                    author_id=self.author.id,
                    title="Wanted book",
                    status="wanted",
                ),
            ]
        )
        self.db.commit()

        response = list_collection_item_counts(self.db, self.user)
        counts = {
            (collection.collection_id, item.type.value): (
                item.count,
                item.wanted_count,
            )
            for collection in response.collections
            for item in collection.counts
        }

        self.assertEqual(
            counts,
            {
                (self.games.id, "console"): (1, 0),
                (self.games.id, "game"): (2, 1),
                (self.library.id, "book"): (3, 1),
            },
        )

    def test_the_query_count_does_not_grow_with_the_collections(self) -> None:
        for _ in range(5):
            self.add_games(self.add_collection(self.user, "video_game"), 1)
            self.add_books(self.add_collection(self.user, "book"), 1)
        self.db.commit()
        self.db.refresh(self.user)
        statements: list[str] = []

        def record(_conn, _cursor, statement, *_args) -> None:
            statements.append(statement)

        event.listen(self.engine, "before_cursor_execute", record)
        try:
            counts = self.counts(self.user)
        finally:
            event.remove(self.engine, "before_cursor_execute", record)

        self.assertEqual(len(counts), 12)
        self.assertEqual(len(statements), 4)

    def test_the_route_requires_sign_in_and_comes_before_the_id_route(self) -> None:
        routes = [
            route
            for route in app.routes
            if isinstance(route, APIRoute) and "GET" in route.methods
        ]
        paths = [route.path for route in routes]
        route = routes[paths.index("/collections/item-counts")]

        calls = [dependency.call for dependency in route.dependant.dependencies]
        self.assertIn(get_current_user, calls)
        self.assertLess(
            paths.index("/collections/item-counts"),
            paths.index("/collections/{collection_id}"),
        )


if __name__ == "__main__":
    unittest.main()
