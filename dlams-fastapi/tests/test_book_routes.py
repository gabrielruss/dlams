import os
import unittest
from datetime import UTC, date, datetime, timedelta

os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("SECRET_KEY", "test-only-secret")

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.collections.books.author_routes import list_authors
from app.collections.books.book_routes import (
    create_book,
    delete_book,
    list_books,
    update_book,
)
from app.collections.books.schemas import BookCreate, BookResponse, BookUpdate
from app.db import Base
from app.models import Book, Collection, ItemStatus, User


class BookRouteTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(self.engine)
        self.db = Session(self.engine)
        self.owner = User(username="owner", hashed_password="hash")
        self.other = User(username="other", hashed_password="hash")
        self.db.add_all([self.owner, self.other])
        self.db.flush()
        self.shelf = self.add_collection(self.owner, "book")
        self.db.commit()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def add_collection(self, owner: User, collection_type: str) -> Collection:
        collection = Collection(owner_id=owner.id, name="Shelf", type=collection_type)
        self.db.add(collection)
        self.db.flush()
        return collection

    def add_book(self, collection: Collection | None = None, **fields) -> BookResponse:
        return create_book(
            BookCreate(**self.book_fields(**fields)),
            collection or self.shelf,
            self.db,
        )

    def book_fields(self, **fields) -> dict:
        return {
            "status": "owned",
            "title": "Dune",
            "author": "Frank Herbert",
            "format": "Paperback",
            **fields,
        }

    def author_names(self, user: User) -> list[str]:
        return [author.name for author in list_authors(self.db, user).authors]

    def test_adds_and_lists_a_book(self) -> None:
        self.add_book(
            title="  Dune ", edition=" 2017 cover ", finished_reading=date(2026, 11, 1)
        )

        book = list_books(self.shelf, self.db).books[0]
        self.assertEqual(book.title, "Dune")
        self.assertEqual(book.author, "Frank Herbert")
        self.assertEqual(book.edition, "2017 cover")
        self.assertEqual(book.format.value, "Paperback")
        self.assertEqual(book.finished_reading, date(2026, 11, 1))

    def test_refuses_a_book_in_a_video_game_collection(self) -> None:
        games = self.add_collection(self.owner, "video_game")

        with self.assertRaises(HTTPException) as raised:
            self.add_book(games)

        self.assertEqual(raised.exception.status_code, 409)
        self.assertIsNone(self.db.scalar(select(Book.id)))

    def test_refuses_blank_text(self) -> None:
        for field in ("title", "author"):
            with self.subTest(field=field):
                with self.assertRaises(ValidationError) as raised:
                    BookCreate(**self.book_fields(**{field: "  "}))
                error = raised.exception.errors()[0]
                self.assertEqual(error["type"], "string_too_short")
                self.assertEqual(error["loc"], (field,))

    def test_text_is_trimmed_before_its_length_is_checked(self) -> None:
        request = BookCreate(
            **self.book_fields(title=f" {'a' * 200} ", edition=f" {'b' * 100} ")
        )

        self.assertEqual(request.title, "a" * 200)
        self.assertEqual(request.edition, "b" * 100)
        for fields in ({"title": "a" * 201}, {"edition": "b" * 101}):
            with self.subTest(fields=fields):
                with self.assertRaises(ValidationError) as raised:
                    BookCreate(**self.book_fields(**fields))
                error = raised.exception.errors()[0]
                self.assertEqual(error["type"], "string_too_long")

    def test_a_blank_or_missing_edition_is_none(self) -> None:
        for fields in ({"edition": "  "}, {"edition": None}, {}):
            with self.subTest(fields=fields):
                request = BookCreate(**self.book_fields(**fields))
                self.assertIsNone(request.edition)

    def test_refuses_a_future_finish_date_and_an_unknown_format(self) -> None:
        future = datetime.now(UTC).date() + timedelta(days=1)
        for fields in ({"finished_reading": future}, {"format": "Ebook"}):
            with self.subTest(fields=fields):
                with self.assertRaises(ValidationError):
                    BookCreate(**self.book_fields(**fields))

    def test_a_wanted_book_needs_no_format_and_has_no_finish_date(self) -> None:
        self.add_book(status="wanted", format=None)
        self.add_book(title="Dune Messiah", status="wanted", format="Hardcover")

        books = list_books(self.shelf, self.db).books
        self.assertEqual(
            [(book.status, book.format) for book in books],
            [(ItemStatus.WANTED, None), (ItemStatus.WANTED, "Hardcover")],
        )
        with self.assertRaises(ValidationError) as raised:
            BookCreate(
                **self.book_fields(status="wanted", finished_reading=date(2026, 11, 1))
            )
        error = raised.exception.errors()[0]
        self.assertEqual(error["type"], "value_error")
        self.assertEqual(error["loc"], ("finished_reading",))

    def test_got_it_needs_a_format_and_keeps_the_books_id(self) -> None:
        wanted = self.add_book(status="wanted", format=None)

        with self.assertRaises(ValidationError) as raised:
            BookUpdate(**self.book_fields(format=None))
        error = raised.exception.errors()[0]
        self.assertEqual(error["type"], "missing")
        self.assertEqual(error["loc"], ("format",))

        owned = update_book(
            wanted.id,
            BookUpdate(**self.book_fields(finished_reading=date(2026, 11, 1))),
            self.shelf,
            self.db,
        )
        self.assertEqual(owned.id, wanted.id)
        self.assertEqual(owned.status, ItemStatus.OWNED)
        self.assertEqual(owned.format, "Paperback")

    def test_updating_a_book_drops_an_author_no_book_uses(self) -> None:
        book = self.add_book()

        updated = update_book(
            book.id,
            BookUpdate(
                **self.book_fields(
                    title="The Eye of the World",
                    author="Robert Jordan",
                    edition=" ",
                    format="Hardcover",
                )
            ),
            self.shelf,
            self.db,
        )

        self.assertEqual(updated.title, "The Eye of the World")
        self.assertEqual(updated.author, "Robert Jordan")
        self.assertIsNone(updated.edition)
        self.assertEqual(updated.format.value, "Hardcover")
        self.assertEqual(self.author_names(self.owner), ["Robert Jordan"])

    def test_changing_only_capitals_renames_the_author_everywhere(self) -> None:
        book = self.add_book(author="frank herbert")
        self.add_book(title="Dune Messiah")

        update_book(book.id, BookUpdate(**self.book_fields()), self.shelf, self.db)

        self.assertEqual(self.author_names(self.owner), ["Frank Herbert"])
        authors = {book.author for book in list_books(self.shelf, self.db).books}
        self.assertEqual(authors, {"Frank Herbert"})

    def test_deleting_the_last_book_drops_its_author(self) -> None:
        first = self.add_book()
        second = self.add_book(title="Dune Messiah")

        delete_book(first.id, self.shelf, self.db)
        self.assertEqual(self.author_names(self.owner), ["Frank Herbert"])
        delete_book(second.id, self.shelf, self.db)

        self.assertEqual(self.author_names(self.owner), [])
        self.assertEqual(list_books(self.shelf, self.db).books, [])

    def test_a_book_is_only_found_in_its_own_collection(self) -> None:
        book = self.add_book()
        other_shelf = self.add_collection(self.owner, "book")

        with self.assertRaises(HTTPException) as raised:
            update_book(book.id, BookUpdate(**self.book_fields()), other_shelf, self.db)
        self.assertEqual(raised.exception.status_code, 404)
        with self.assertRaises(HTTPException) as raised:
            delete_book(book.id, other_shelf, self.db)
        self.assertEqual(raised.exception.status_code, 404)

    def test_lists_only_the_signed_in_users_authors(self) -> None:
        self.add_book(author="Terry Pratchett")
        self.add_book(author="frank herbert")
        self.add_book(self.add_collection(self.other, "book"), author="Robert Jordan")

        self.assertEqual(
            self.author_names(self.owner), ["frank herbert", "Terry Pratchett"]
        )
        self.assertEqual(self.author_names(self.other), ["Robert Jordan"])


if __name__ == "__main__":
    unittest.main()
