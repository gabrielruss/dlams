import { screen } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { expectNoViolations } from "@/test/axe"
import { renderApp } from "@/test/renderApp"
import { server } from "@/test/server"

const api = "http://localhost/api"

const dune = {
  id: 1,
  title: "Dune",
  author_id: 1,
  author: "Frank Herbert",
  edition: "2017 cover",
  format: "Paperback",
  finished_reading: "2026-11-01",
}

const emma = {
  id: 2,
  title: "Emma",
  author_id: 2,
  author: "Jane Austen",
  edition: null,
  format: "Hardcover",
  finished_reading: null,
}

function signIn(books: unknown[], access = "owner") {
  server.use(
    http.get(`${api}/verify`, () =>
      HttpResponse.json({
        user: { id: 1, username: "test-user", role: "user" },
      }),
    ),
    http.get(`${api}/collections`, () =>
      HttpResponse.json({
        collections: [
          { id: 1, owner_id: 1, name: "Library", type: "book", access },
        ],
      }),
    ),
    http.get(`${api}/collections/item-counts`, () =>
      HttpResponse.json({
        collections: [
          {
            collection_id: 1,
            counts: [{ type: "book", count: books.length }],
          },
        ],
      }),
    ),
    http.get(`${api}/collections/1/links`, () =>
      HttpResponse.json({ links: [] }),
    ),
    http.get(`${api}/collections/1/books`, () => HttpResponse.json({ books })),
  )
}

describe("book collection", () => {
  it("lists each book with its details", async () => {
    signIn([dune, emma])

    const { container } = renderApp("/")

    expect(await screen.findByText("Dune")).toBeInTheDocument()
    expect(
      screen.getByText(
        "Frank Herbert · 2017 cover · Paperback · Finished 11-01-2026",
      ),
    ).toBeInTheDocument()
    expect(screen.getByText("Emma")).toBeInTheDocument()
    expect(screen.getByText("Jane Austen · Hardcover")).toBeInTheDocument()
    expect(await screen.findByText("2 books")).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it("says when there are no books", async () => {
    signIn([])

    renderApp("/")

    expect(
      await screen.findByText("No books in this collection yet."),
    ).toBeInTheDocument()
  })

  it("says when the collection is read-only", async () => {
    signIn([dune], "view-only")

    renderApp("/")

    expect(
      await screen.findByText("This collection is read-only."),
    ).toBeInTheDocument()
  })

  it("shows the error when the books could not load", async () => {
    signIn([])
    server.use(
      http.get(`${api}/collections/1/books`, () =>
        HttpResponse.json({ detail: "Could not load" }, { status: 400 }),
      ),
    )

    renderApp("/")

    expect(await screen.findByText("Could not load")).toBeInTheDocument()
  })
})
