import { screen, within } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import { expectNoViolations } from "@/test/axe"
import { server } from "@/test/server"
import { renderApp } from "@/test/renderApp"

const api = "http://localhost/api"

function cardTitled(title: string) {
  const card = screen
    .getByRole("heading", { name: title, level: 2 })
    .closest<HTMLElement>('[data-slot="card"]')
  if (!card) throw new Error(`No card titled ${title}`)
  return card
}

function shareCollection() {
  server.use(
    http.get(`${api}/shared/token-1`, () =>
      HttpResponse.json({
        name: "Retro game shelf",
        type: "video_game",
        consoles: [
          {
            id: 1,
            status: "owned",
            console_label_id: 1,
            label: "Xbox 360",
            edition: "Original White",
            condition: "CIB",
          },
        ],
        games: [
          {
            id: 1,
            name: "Halo 3",
            condition: "CIB",
            status: "owned",
            console_label_id: 1,
            console_label: "Xbox 360",
            last_played: null,
            completed: true,
          },
          {
            id: 2,
            name: "Pokémon Red",
            condition: "Loose",
            status: "owned",
            console_label_id: 2,
            console_label: "Game Boy",
            last_played: null,
            completed: false,
          },
        ],
        books: [],
      }),
    ),
  )
}

function shareBookCollection() {
  server.use(
    http.get(`${api}/shared/token-2`, () =>
      HttpResponse.json({
        name: "Library",
        type: "book",
        consoles: [],
        games: [],
        books: [
          {
            id: 1,
            title: "Dune",
            status: "owned",
            author_id: 1,
            author: "Frank Herbert",
            edition: null,
            format: "Paperback",
            finished_reading: null,
          },
          {
            id: 2,
            title: "Emma",
            status: "owned",
            author_id: 2,
            author: "Jane Austen",
            edition: null,
            format: "Hardcover",
            finished_reading: null,
          },
        ],
      }),
    ),
  )
}

describe("the shared collection page", () => {
  it("shows the collection read-only without signing in", async () => {
    shareCollection()

    renderApp("/s/token-1")

    expect(
      await screen.findByRole("heading", { name: "Retro game shelf" }),
    ).toBeInTheDocument()
    expect(screen.getByText("Halo 3")).toBeInTheDocument()
    expect(screen.getByText("Xbox 360 — Original White")).toBeInTheDocument()
    expect(screen.getByText(/This view is read-only/)).toBeInTheDocument()
    expect(screen.getByText("Video games")).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^(Add|Edit|Delete|Share)/ }),
    ).not.toBeInTheDocument()
  })

  it("says when a link is no longer active", async () => {
    server.use(
      http.get(`${api}/shared/gone`, () =>
        HttpResponse.json(
          { detail: "This link is no longer active." },
          { status: 404 },
        ),
      ),
    )

    renderApp("/s/gone")

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This link is no longer active.",
    )
  })

  it("narrows its lists as you type, ignoring accents", async () => {
    shareCollection()
    const { user } = renderApp("/s/token-1")
    await screen.findByText("Halo 3")

    await user.type(
      screen.getByRole("searchbox", { name: "Search this collection" }),
      "pokemon",
    )

    expect(screen.getByText("Pokémon Red")).toBeInTheDocument()
    expect(screen.queryByText("Halo 3")).not.toBeInTheDocument()
    expect(screen.getByText("No consoles match.")).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("1 of 3 items match")
  })

  it("matches a game by its console", async () => {
    shareCollection()
    const { user } = renderApp("/s/token-1")
    await screen.findByText("Halo 3")

    await user.type(
      screen.getByRole("searchbox", { name: "Search this collection" }),
      "xbox",
    )

    expect(screen.getByText("Halo 3")).toBeInTheDocument()
    expect(screen.getByText("Xbox 360 — Original White")).toBeInTheDocument()
    expect(screen.queryByText("Pokémon Red")).not.toBeInTheDocument()
  })

  it("says when nothing matches, and clears on Escape", async () => {
    shareCollection()
    const { user } = renderApp("/s/token-1")
    await screen.findByText("Halo 3")
    const searchBox = screen.getByRole("searchbox", {
      name: "Search this collection",
    })

    await user.type(searchBox, "zelda")
    expect(screen.getByRole("status")).toHaveTextContent(
      'Nothing matches "zelda".',
    )
    expect(screen.getByText("No games match.")).toBeInTheDocument()

    await user.keyboard("{Escape}")
    expect(searchBox).toHaveValue("")
    expect(screen.getByText("Halo 3")).toBeInTheDocument()
    expect(screen.getByText("Pokémon Red")).toBeInTheDocument()
  })

  it("has no accessibility violations", async () => {
    shareCollection()

    const { container } = renderApp("/s/token-1")
    await screen.findByText("Halo 3")

    await expectNoViolations(container)
  })

  it("shows a video-game collection's counts", async () => {
    shareCollection()

    renderApp("/s/token-1")

    expect((await screen.findAllByText("2 games")).length).toBeGreaterThan(0)
    expect(screen.getAllByText("1 console").length).toBeGreaterThan(0)
    expect(
      screen.queryByRole("heading", { name: "Books" }),
    ).not.toBeInTheDocument()
  })

  it("shows a book collection's books and count", async () => {
    shareBookCollection()

    const { container } = renderApp("/s/token-2")

    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Books" })).toBeInTheDocument()
    expect(screen.getByText("Dune")).toBeInTheDocument()
    expect(screen.getByText("Jane Austen · Hardcover")).toBeInTheDocument()
    expect(screen.getAllByText("2 books").length).toBeGreaterThan(0)
    expect(
      screen.queryByRole("heading", { name: "Games" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /^(Add|Edit|Delete|View)/ }),
    ).not.toBeInTheDocument()
    await expectNoViolations(container)
  })

  it("leaves wishlist items out of the counts", async () => {
    server.use(
      http.get(`${api}/shared/token-3`, () =>
        HttpResponse.json({
          name: "Library",
          type: "book",
          consoles: [],
          games: [],
          books: [
            {
              id: 1,
              title: "Dune",
              status: "owned",
              author_id: 1,
              author: "Frank Herbert",
              edition: null,
              format: "Paperback",
              finished_reading: null,
            },
            {
              id: 2,
              title: "Dune Messiah",
              status: "wanted",
              author_id: 1,
              author: "Frank Herbert",
              edition: null,
              format: null,
              finished_reading: null,
            },
          ],
        }),
      ),
    )

    renderApp("/s/token-3")

    expect((await screen.findAllByText("1 book")).length).toBeGreaterThan(0)
    expect(screen.queryByText("2 books")).not.toBeInTheDocument()
  })

  it("shows wanted games and consoles in their own cards", async () => {
    server.use(
      http.get(`${api}/shared/token-4`, () =>
        HttpResponse.json({
          name: "Retro game shelf",
          type: "video_game",
          consoles: [],
          games: [
            {
              id: 1,
              name: "Halo 3",
              condition: "CIB",
              status: "owned",
              console_label_id: 1,
              console_label: "Xbox 360",
              last_played: null,
              completed: false,
            },
            {
              id: 2,
              name: "Halo 4",
              condition: null,
              status: "wanted",
              console_label_id: 1,
              console_label: "Xbox 360",
              last_played: null,
              completed: false,
            },
          ],
          books: [],
        }),
      ),
    )

    const { container } = renderApp("/s/token-4")
    await screen.findByText("Halo 4")

    const wantedGames = cardTitled("Wanted games")
    expect(within(wantedGames).getByText("Halo 4")).toBeInTheDocument()
    expect(within(wantedGames).queryByText("Halo 3")).not.toBeInTheDocument()
    expect(
      within(cardTitled("Games")).queryByText("Halo 4"),
    ).not.toBeInTheDocument()
    expect(
      within(cardTitled("Wanted consoles")).getByText("No wanted consoles."),
    ).toBeInTheDocument()
    await expectNoViolations(container)
  })

  it("leaves the wanted cards off when nothing is wanted", async () => {
    shareCollection()

    renderApp("/s/token-1")
    await screen.findByText("Halo 3")

    expect(
      screen.queryByRole("heading", { name: "Wanted games" }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "Wanted consoles" }),
    ).not.toBeInTheDocument()
  })

  it("shows a wanted book in its own card without a format", async () => {
    server.use(
      http.get(`${api}/shared/token-5`, () =>
        HttpResponse.json({
          name: "Library",
          type: "book",
          consoles: [],
          games: [],
          books: [
            {
              id: 2,
              title: "Dune Messiah",
              status: "wanted",
              author_id: 1,
              author: "Frank Herbert",
              edition: null,
              format: null,
              finished_reading: null,
            },
          ],
        }),
      ),
    )

    renderApp("/s/token-5")
    await screen.findByText("Dune Messiah")

    const wantedBooks = cardTitled("Wanted books")
    expect(within(wantedBooks).getByText("Frank Herbert")).toBeInTheDocument()
    expect(
      within(cardTitled("Books")).getByText("No books in this collection yet."),
    ).toBeInTheDocument()
  })

  it("narrows a book collection by author", async () => {
    shareBookCollection()
    const { user } = renderApp("/s/token-2")
    await screen.findByText("Dune")

    await user.type(
      screen.getByRole("searchbox", { name: "Search this collection" }),
      "austen",
    )

    expect(screen.getByText("Emma")).toBeInTheDocument()
    expect(screen.queryByText("Dune")).not.toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("1 of 2 items match")

    await user.clear(
      screen.getByRole("searchbox", { name: "Search this collection" }),
    )
    await user.type(
      screen.getByRole("searchbox", { name: "Search this collection" }),
      "tolkien",
    )
    expect(screen.getByText("No books match.")).toBeInTheDocument()
  })
})
