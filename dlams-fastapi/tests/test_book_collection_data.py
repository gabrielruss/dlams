import os
import unittest
from datetime import date

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from fastapi import HTTPException
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.auth.sandbox import (
    MAX_SANDBOX_ITEMS,
    check_item_limit,
    create_sandbox_user,
    delete_sandbox_user,
)
from app.collections.books.authors import get_or_create_author
from app.collections.routes import delete_collection
from app.db import Base
from app.models import Author, Book, Collection, User, UserRole


class BookCollectionDataTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.template = User(
            username="demo-user",
            hashed_password="hash",
            role=UserRole.TEMPLATE.value,
        )
        self.db.add(self.template)
        self.db.flush()
        self.shelf = self.add_collection("Fantasy shelf")
        self.other_shelf = self.add_collection("Other shelf")
        self.add_book(self.shelf, "The Eye of the World", "Robert Jordan")
        self.add_book(self.shelf, "Dune", "Frank Herbert")
        self.add_book(self.other_shelf, "The Great Hunt", "robert jordan")
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def add_collection(self, name: str) -> Collection:
        collection = Collection(owner_id=self.template.id, name=name, type="book")
        self.db.add(collection)
        self.db.flush()
        return collection

    def add_book(self, collection: Collection, title: str, author: str) -> None:
        self.db.add(
            Book(
                collection_id=collection.id,
                author_id=get_or_create_author(self.db, collection.owner_id, author).id,
                title=title,
                edition="2017 cover",
                format="Paperback",
                finished_reading=date(2026, 11, 1),
            )
        )

    def author_names(self, user_id: int) -> list[str]:
        return list(
            self.db.scalars(
                select(Author.name)
                .where(Author.user_id == user_id)
                .order_by(Author.name)
            ).all()
        )

    def test_authors_match_without_case(self) -> None:
        self.assertEqual(
            self.author_names(self.template.id), ["Frank Herbert", "Robert Jordan"]
        )

    def test_a_blank_author_is_refused(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            get_or_create_author(self.db, self.template.id, "  ")

        self.assertEqual(raised.exception.status_code, 422)

    def test_a_sandbox_gets_its_own_copy_of_the_books(self) -> None:
        sandbox_user = create_sandbox_user(self.db)

        copies = self.db.execute(
            select(Book, Author)
            .join(Author, Author.id == Book.author_id)
            .join(Collection, Collection.id == Book.collection_id)
            .where(Collection.owner_id == sandbox_user.id)
            .order_by(Book.id)
        ).all()
        self.assertEqual(
            [(book.title, author.name) for book, author in copies],
            [
                ("The Eye of the World", "Robert Jordan"),
                ("Dune", "Frank Herbert"),
                ("The Great Hunt", "Robert Jordan"),
            ],
        )
        for book, author in copies:
            self.assertEqual(author.user_id, sandbox_user.id)
            self.assertEqual(book.edition, "2017 cover")
            self.assertEqual(book.format, "Paperback")
            self.assertEqual(book.finished_reading, date(2026, 11, 1))

    def test_deleting_a_sandbox_leaves_the_template_books(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        sandbox_id = sandbox_user.id

        delete_sandbox_user(self.db, sandbox_user)
        self.db.commit()

        self.assertEqual(self.author_names(sandbox_id), [])
        self.assertEqual(len(self.db.scalars(select(Book)).all()), 3)

    def test_deleting_a_collection_keeps_authors_still_in_use(self) -> None:
        delete_collection(self.shelf, self.db)

        titles = self.db.scalars(select(Book.title)).all()
        self.assertEqual(list(titles), ["The Great Hunt"])
        self.assertEqual(self.author_names(self.template.id), ["Robert Jordan"])

    def test_books_count_toward_the_sandbox_item_limit(self) -> None:
        sandbox_user = create_sandbox_user(self.db)
        collection = self.db.scalars(
            select(Collection).where(Collection.owner_id == sandbox_user.id)
        ).first()
        check_item_limit(self.db, collection)
        for number in range(MAX_SANDBOX_ITEMS - 3):
            self.add_book(collection, f"Book {number}", "Frank Herbert")
        self.db.commit()

        with self.assertRaises(HTTPException) as raised:
            check_item_limit(self.db, collection)

        self.assertEqual(raised.exception.status_code, 403)


if __name__ == "__main__":
    unittest.main()
