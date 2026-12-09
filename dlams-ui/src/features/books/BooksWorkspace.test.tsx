import { screen, waitFor, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"

import { expectNoViolations } from "@/test/axe"
import { renderApp } from "@/test/renderApp"
import { server } from "@/test/server"

const api = "http://localhost/api"

const dune = {
  id: 1,
  title: "Dune",
  status: "owned",
  author_id: 1,
  author: "Frank Herbert",
  edition: "2017 cover",
  format: "Paperback",
  finished_reading: "2026-11-01",
}

const emma = {
  id: 2,
  title: "Emma",
  status: "owned",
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
            counts: [{ type: "book", count: books.length, wanted_count: 0 }],
          },
        ],
      }),
    ),
    http.get(`${api}/collections/1/links`, () =>
      HttpResponse.json({ links: [] }),
    ),
    http.get(`${api}/collections/1/books`, () => HttpResponse.json({ books })),
    http.get(`${api}/authors`, () =>
      HttpResponse.json({ authors: [{ id: 1, name: "Frank Herbert" }] }),
    ),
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

  it("hides Add book and row buttons from a read-only reader", async () => {
    signIn([dune], "view-only")

    renderApp("/")

    expect(await screen.findByText("Dune")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: "Add book" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^View Dune/ }),
    ).not.toBeInTheDocument()
  })

  it("opens a book's row to view its details", async () => {
    signIn([dune, emma])

    const { user } = renderApp("/")
    await user.click(await screen.findByRole("button", { name: /^View Dune/ }))
    const drawer = await screen.findByRole("dialog")

    expect(
      within(drawer).getByRole("heading", { name: "Dune" }),
    ).toBeInTheDocument()
    expect(within(drawer).getByText("Frank Herbert")).toBeInTheDocument()
    expect(within(drawer).getByText("2017 cover")).toBeInTheDocument()
    expect(within(drawer).getByText("Paperback")).toBeInTheDocument()
    expect(within(drawer).getByText("11-01-2026")).toBeInTheDocument()
    expect(
      within(drawer).getByRole("button", { name: "Delete book" }),
    ).toBeInTheDocument()
    expect(within(drawer).queryByLabelText("Title")).not.toBeInTheDocument()
  })

  it("adds a book with a new author", async () => {
    signIn([])
    let savedBody: unknown = null
    server.use(
      http.post(`${api}/collections/1/books`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json({ ...emma, id: 3 })
      }),
    )

    const { user } = renderApp("/")
    await user.click(await screen.findByRole("button", { name: "Add book" }))
    const drawer = await screen.findByRole("dialog")
    expect(
      within(drawer).getByRole("heading", { name: "Add book" }),
    ).toBeInTheDocument()

    within(drawer).getByLabelText("Title").focus()
    await user.keyboard("The Dispossessed")
    within(drawer).getByLabelText("Author").focus()
    await user.keyboard("Ursula K. Le Guin")
    const addAuthor = await screen.findByRole("option", {
      name: 'Add "Ursula K. Le Guin"',
      hidden: true,
    })
    await user.click(addAuthor)
    within(drawer).getByLabelText("Format").focus()
    await user.keyboard("{Enter}")
    const hardcover = await screen.findByRole("option", {
      name: "Hardcover",
      hidden: true,
    })
    hardcover.focus()
    await user.keyboard("{Enter}")
    within(drawer).getByRole("button", { name: "Save book" }).focus()
    await user.keyboard("{Enter}")

    await waitFor(() =>
      expect(savedBody).toEqual({
        status: "owned",
        title: "The Dispossessed",
        author: "Ursula K. Le Guin",
        edition: null,
        format: "Hardcover",
        finished_reading: null,
      }),
    )
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
  })

  it("shows what is missing when saving an empty book", async () => {
    signIn([])

    const { user } = renderApp("/")
    await user.click(await screen.findByRole("button", { name: "Add book" }))
    const drawer = await screen.findByRole("dialog")
    within(drawer).getByRole("button", { name: "Save book" }).focus()
    await user.keyboard("{Enter}")

    expect(
      await within(drawer).findByText("Title is required"),
    ).toBeInTheDocument()
    expect(within(drawer).getByText("Author is required")).toBeInTheDocument()
  })

  it("closes and lists the new values after saving an edit", async () => {
    let savedTitle = dune.title
    signIn([dune])
    server.use(
      http.get(`${api}/collections/1/books`, () =>
        HttpResponse.json({ books: [{ ...dune, title: savedTitle }] }),
      ),
      http.put(`${api}/collections/1/books/1`, async ({ request }) => {
        const body = (await request.json()) as { title: string }
        savedTitle = body.title
        return HttpResponse.json({ ...dune, title: savedTitle })
      }),
    )

    const { user } = renderApp("/?collection=1&item=book-1")
    const drawer = await screen.findByRole("dialog")
    within(drawer).getByRole("button", { name: "Edit" }).focus()
    await user.keyboard("{Enter}")
    expect(
      within(drawer).getByRole("heading", { name: "Edit book" }),
    ).toBeInTheDocument()
    const title = within(drawer).getByLabelText("Title")
    expect(title).toHaveValue("Dune")
    title.focus()
    await user.clear(title)
    await user.keyboard("Dune Messiah{Enter}")

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
    expect(await screen.findByText("Dune Messiah")).toBeInTheDocument()
    expect(savedTitle).toBe("Dune Messiah")
  })

  it("deletes a book from its drawer after confirming", async () => {
    signIn([dune])
    let deleted = false
    server.use(
      http.delete(`${api}/collections/1/books/1`, () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    vi.spyOn(window, "confirm").mockReturnValueOnce(true)

    const { user } = renderApp("/?collection=1&item=book-1")
    const drawer = await screen.findByRole("dialog")
    within(drawer).getByRole("button", { name: "Delete book" }).focus()
    await user.keyboard("{Enter}")

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    )
    expect(deleted).toBe(true)
    expect(window.confirm).toHaveBeenCalledWith(
      'Delete "Dune"? This cannot be undone.',
    )
  })

  it("has no accessibility violations viewing and editing a book", async () => {
    signIn([dune])

    const { user } = renderApp("/?collection=1&item=book-1")
    const drawer = await screen.findByRole("dialog")
    await expectNoViolations(document.body)

    within(drawer).getByRole("button", { name: "Edit" }).focus()
    await user.keyboard("{Enter}")
    expect(within(drawer).getByLabelText("Title")).toBeInTheDocument()
    await expectNoViolations(document.body)
  })
})

describe("the book wishlist", () => {
  const wantedBook = {
    id: 3,
    title: "Dune Messiah",
    status: "wanted",
    author_id: 1,
    author: "Frank Herbert",
    edition: null,
    format: null,
    finished_reading: null,
  }

  function cardTitled(title: string) {
    const card = screen
      .getByRole("heading", { name: title, level: 2 })
      .closest<HTMLElement>('[data-slot="card"]')
    if (!card) throw new Error(`No card titled ${title}`)
    return card
  }

  it("lists wanted books in their own card", async () => {
    signIn([dune, wantedBook])

    renderApp("/")
    await screen.findByText("Dune Messiah")

    expect(
      within(cardTitled("Wanted books")).queryByText("Dune"),
    ).not.toBeInTheDocument()
    expect(
      within(cardTitled("Books")).queryByText("Dune Messiah"),
    ).not.toBeInTheDocument()
  })

  it("adds a wanted book with any format", async () => {
    signIn([])
    let savedBody: unknown = null
    server.use(
      http.post(`${api}/collections/1/books`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json(wantedBook)
      }),
    )

    const { user } = renderApp("/")
    await user.click(
      await screen.findByRole("button", { name: "Add wanted book" }),
    )
    const drawer = await screen.findByRole("dialog")
    expect(
      within(drawer).getByRole("heading", { name: "Add book to wishlist" }),
    ).toBeInTheDocument()
    expect(within(drawer).getByLabelText("Format")).toHaveTextContent(
      "Any format",
    )
    expect(
      within(drawer).queryByText("Finished reading"),
    ).not.toBeInTheDocument()
    await expectNoViolations(document.body)

    within(drawer).getByLabelText("Title").focus()
    await user.keyboard("Dune Messiah")
    within(drawer).getByLabelText("Author").focus()
    await user.keyboard("Frank")
    await user.click(
      await screen.findByRole("option", {
        name: "Frank Herbert",
        hidden: true,
      }),
    )
    within(drawer).getByRole("button", { name: "Save book" }).focus()
    await user.keyboard("{Enter}")

    await waitFor(() =>
      expect(savedBody).toEqual({
        status: "wanted",
        title: "Dune Messiah",
        author: "Frank Herbert",
        edition: null,
        format: null,
        finished_reading: null,
      }),
    )
  })

  it("moves a wanted book into the collection with Got it", async () => {
    signIn([wantedBook])
    let savedBody: unknown = null
    server.use(
      http.put(`${api}/collections/1/books/3`, async ({ request }) => {
        savedBody = await request.json()
        return HttpResponse.json({
          ...wantedBook,
          status: "owned",
          format: "Paperback",
        })
      }),
    )

    const { user } = renderApp("/?collection=1&item=book-3")
    const drawer = await screen.findByRole("dialog")
    within(drawer).getByRole("button", { name: "Got it" }).focus()
    await user.keyboard("{Enter}")

    expect(
      within(drawer).getByRole("heading", { name: "Add book to collection" }),
    ).toBeInTheDocument()
    expect(within(drawer).getByLabelText("Format")).toHaveTextContent(
      "Paperback",
    )
    expect(within(drawer).getByText("Finished reading")).toBeInTheDocument()
    within(drawer).getByRole("button", { name: "Save book" }).focus()
    await user.keyboard("{Enter}")

    await waitFor(() =>
      expect(savedBody).toEqual({
        status: "owned",
        title: "Dune Messiah",
        author: "Frank Herbert",
        edition: null,
        format: "Paperback",
        finished_reading: null,
      }),
    )
  })

  it("shows a wanted book's drawer without finished reading", async () => {
    signIn([wantedBook])

    renderApp("/?collection=1&item=book-3")
    const drawer = await screen.findByRole("dialog")

    expect(within(drawer).getByText("Format")).toBeInTheDocument()
    expect(
      within(drawer).queryByText("Finished reading"),
    ).not.toBeInTheDocument()
  })
})
