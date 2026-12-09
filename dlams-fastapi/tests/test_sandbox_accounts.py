import os
import unittest
from datetime import UTC, datetime, timedelta

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from fastapi import HTTPException, Response
from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import Session

from app.auth.admin_routes import set_user_role
from app.auth.routes import create_demo_session, logout
from app.auth.sandbox import MAX_SANDBOXES, create_sandbox_user
from app.auth.schemas import AdminUserRoleUpdate
from app.collections.permissions import get_writable_collection
from app.collections.routes import (
    create_collection,
    create_grant,
    create_link,
    delete_grant,
    list_grants,
)
from app.collections.schemas import CollectionCreate, GrantCreate, LinkCreate
from app.collections.video_games.game_routes import create_game, delete_game
from app.collections.video_games.schemas import GameCreate
from app.db import Base
from app.models import (
    Collection,
    CollectionLink,
    Console,
    ConsoleLabel,
    Game,
    ItemStatus,
    User,
    UserRole,
    VideoGameCondition,
)


class SandboxAccountTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.admin = User(
            username="admin",
            hashed_password="hash",
            role=UserRole.ADMIN.value,
        )
        self.member = User(username="member", hashed_password="hash")
        self.template = User(
            username="demo-user",
            hashed_password="hash",
            role=UserRole.TEMPLATE.value,
        )
        self.db.add_all([self.admin, self.member, self.template])
        self.db.flush()
        label = ConsoleLabel(user_id=self.template.id, name="Xbox 360")
        self.template_collection = Collection(
            owner_id=self.template.id,
            name="Retro game shelf",
        )
        self.db.add_all([label, self.template_collection])
        self.db.flush()
        self.db.add_all(
            [
                Console(
                    collection_id=self.template_collection.id,
                    console_label_id=label.id,
                    edition="White",
                    condition="CIB",
                ),
                Game(
                    collection_id=self.template_collection.id,
                    console_label_id=label.id,
                    name="Halo 3",
                    condition="CIB",
                ),
                Game(
                    collection_id=self.template_collection.id,
                    console_label_id=label.id,
                    name="Gears of War",
                    condition="Loose",
                ),
            ]
        )
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def count(self, model, *conditions) -> int:
        return (
            self.db.scalar(select(func.count()).select_from(model).where(*conditions))
            or 0
        )

    def sandbox_collection(self, sandbox_user: User) -> Collection:
        return self.db.scalars(
            select(Collection).where(Collection.owner_id == sandbox_user.id)
        ).one()

    def add_game(self, collection: Collection, name: str = "Example game"):
        return create_game(
            GameCreate(
                name=name,
                condition=VideoGameCondition.LOOSE,
                console_label="Xbox 360",
            ),
            collection,
            self.db,
        )

    def test_a_demo_session_copies_the_template_and_sets_the_cookie(self) -> None:
        response = Response()

        result = create_demo_session(response, self.db)

        sandbox_user = self.db.scalars(
            select(User).where(User.username == result.user.username)
        ).one()
        self.assertEqual(sandbox_user.role, UserRole.SANDBOX.value)
        self.assertTrue(sandbox_user.username.startswith("sandbox-"))
        self.assertIn("access_token=", response.headers["set-cookie"])
        collection = self.sandbox_collection(sandbox_user)
        self.assertEqual(collection.name, "Retro game shelf")
        self.assertEqual(self.count(Console, Console.collection_id == collection.id), 1)
        self.assertEqual(self.count(Game, Game.collection_id == collection.id), 2)
        labels = self.db.scalars(
            select(ConsoleLabel).where(ConsoleLabel.user_id == sandbox_user.id)
        ).all()
        self.assertEqual([label.name for label in labels], ["Xbox 360"])
        game_labels = self.db.scalars(
            select(Game.console_label_id).where(Game.collection_id == collection.id)
        ).all()
        self.assertEqual(set(game_labels), {labels[0].id})

    def age(self, sandbox_user: User, **delta) -> None:
        sandbox_user.created_at = datetime.now(UTC).replace(tzinfo=None) - timedelta(
            **delta
        )
        self.db.commit()

    def share(self, sandbox_user: User) -> None:
        create_link(
            LinkCreate(name=None), self.sandbox_collection(sandbox_user), self.db
        )

    def fill_slots(self) -> list[User]:
        return [create_sandbox_user(self.db) for _ in range(MAX_SANDBOXES)]

    def test_the_demo_is_busy_when_every_sandbox_is_mid_session(self) -> None:
        self.fill_slots()

        with self.assertRaises(HTTPException) as raised:
            create_sandbox_user(self.db)

        self.assertEqual(raised.exception.status_code, 503)
        self.assertEqual(self.count(User, User.role == UserRole.SANDBOX.value), 10)

    def test_a_full_demo_replaces_the_oldest_finished_sandbox_without_links(
        self,
    ) -> None:
        sandboxes = self.fill_slots()
        oldest_with_link, older, newer = sandboxes[:3]
        self.age(oldest_with_link, hours=5)
        self.share(oldest_with_link)
        self.age(older, hours=2)
        self.age(newer, hours=1)
        replaced, kept = older.username, oldest_with_link.username

        create_sandbox_user(self.db)

        self.assertEqual(self.count(User, User.username == replaced), 0)
        self.assertEqual(self.count(User, User.username == kept), 1)
        self.assertEqual(self.count(User, User.role == UserRole.SANDBOX.value), 10)

    def test_a_full_demo_replaces_a_sandbox_with_links_as_a_last_resort(
        self,
    ) -> None:
        sandboxes = self.fill_slots()
        older, newer = sandboxes[:2]
        for sandbox_user, hours in ((older, 3), (newer, 2)):
            self.age(sandbox_user, hours=hours)
            self.share(sandbox_user)
        replaced = older.username

        create_sandbox_user(self.db)

        self.assertEqual(self.count(User, User.username == replaced), 0)
        self.assertEqual(self.count(User, User.username == newer.username), 1)
        self.assertEqual(self.count(CollectionLink), 1)

    def test_deletes_sandboxes_older_than_seven_days(self) -> None:
        expired = create_sandbox_user(self.db)
        finished = create_sandbox_user(self.db)
        self.age(expired, days=7, minutes=1)
        self.age(finished, hours=1)
        expired_username = expired.username

        create_sandbox_user(self.db)

        self.assertEqual(self.count(User, User.username == expired_username), 0)
        self.assertEqual(self.count(User, User.username == finished.username), 1)
        self.assertEqual(self.count(User, User.role == UserRole.SANDBOX.value), 2)
        self.assertEqual(self.count(Collection), 3)
        self.assertEqual(self.count(Game), 6)

    def test_fails_clearly_without_a_template(self) -> None:
        self.template.role = UserRole.USER.value
        self.db.commit()

        with self.assertRaises(HTTPException) as raised:
            create_sandbox_user(self.db)

        self.assertEqual(raised.exception.status_code, 503)

    def test_limits_a_sandbox_to_three_collections(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        for name in ("Second", "Third"):
            create_collection(CollectionCreate(name=name), self.db, sandbox_user)

        with self.assertRaises(HTTPException) as raised:
            create_collection(CollectionCreate(name="Fourth"), self.db, sandbox_user)

        self.assertEqual(raised.exception.status_code, 403)

    def test_limits_a_sandbox_to_thirty_items_including_the_copied_ones(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = self.sandbox_collection(sandbox_user)
        for index in range(27):
            self.add_game(collection, f"Game {index}")

        with self.assertRaises(HTTPException) as raised:
            self.add_game(collection)

        self.assertEqual(raised.exception.status_code, 403)

    def test_wanted_items_count_toward_the_sandbox_item_limit(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = self.sandbox_collection(sandbox_user)
        for index in range(27):
            create_game(
                GameCreate(
                    status=ItemStatus.WANTED,
                    name=f"Wanted {index}",
                    console_label="Xbox 360",
                ),
                collection,
                self.db,
            )

        with self.assertRaises(HTTPException) as raised:
            self.add_game(collection)

        self.assertEqual(raised.exception.status_code, 403)

    def test_regular_users_have_no_item_limit(self) -> None:
        collection = Collection(owner_id=self.member.id, name="Big shelf")
        self.db.add(collection)
        self.db.commit()

        for index in range(31):
            self.add_game(collection, f"Game {index}")

        self.assertEqual(self.count(Game, Game.collection_id == collection.id), 31)

    def test_a_sandbox_cannot_share(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = self.sandbox_collection(sandbox_user)

        for attempt in (
            lambda: create_grant(
                GrantCreate(username="member"), collection, self.db, sandbox_user
            ),
            lambda: list_grants(collection, self.db, sandbox_user),
            lambda: delete_grant(self.member.id, collection, self.db, sandbox_user),
        ):
            with self.assertRaises(HTTPException) as raised:
                attempt()
            self.assertEqual(raised.exception.status_code, 403)

    def test_no_one_can_share_with_a_sandbox(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = Collection(owner_id=self.member.id, name="Shelf")
        self.db.add(collection)
        self.db.commit()

        with self.assertRaises(HTTPException) as raised:
            create_grant(
                GrantCreate(username=sandbox_user.username),
                collection,
                self.db,
                self.member,
            )

        self.assertEqual(raised.exception.status_code, 404)

    def test_deleting_copied_items_leaves_the_template_untouched(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = self.sandbox_collection(sandbox_user)
        game_ids = self.db.scalars(
            select(Game.id).where(Game.collection_id == collection.id)
        ).all()

        for game_id in game_ids:
            delete_game(game_id, collection, self.db)

        self.assertEqual(self.count(Game, Game.collection_id == collection.id), 0)
        self.assertEqual(
            self.count(Game, Game.collection_id == self.template_collection.id), 2
        )

    def test_a_sandbox_cannot_write_to_the_template(self) -> None:
        sandbox_user = create_sandbox_user(self.db)

        with self.assertRaises(HTTPException) as raised:
            get_writable_collection(self.template_collection.id, self.db, sandbox_user)

        self.assertEqual(raised.exception.status_code, 404)

    def test_signing_out_keeps_the_sandbox_and_its_links(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        self.share(sandbox_user)

        logout(Response())

        self.assertEqual(self.count(User, User.id == sandbox_user.id), 1)
        self.assertEqual(self.count(CollectionLink), 1)

    def test_an_admin_cannot_change_a_sandbox_role(self) -> None:
        sandbox_user = create_sandbox_user(self.db)

        with self.assertRaises(HTTPException) as raised:
            set_user_role(
                sandbox_user.id, AdminUserRoleUpdate(role="user"), self.db, self.admin
            )

        self.assertEqual(raised.exception.status_code, 400)


if __name__ == "__main__":
    unittest.main()
