import { screen } from "@testing-library/react"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { renderApp } from "@/test/renderApp"
import { server } from "@/test/server"

const api = "http://localhost/api"

function signIn() {
  server.use(
    http.get(`${api}/verify`, () =>
      HttpResponse.json({
        user: { id: 1, username: "test-user", role: "user" },
      }),
    ),
    http.get(`${api}/collections`, () =>
      HttpResponse.json({
        collections: [
          {
            id: 1,
            owner_id: 1,
            name: "Retro game shelf",
            type: "video_game",
            access: "owner",
          },
        ],
      }),
    ),
    http.get(`${api}/collections/1/consoles`, () =>
      HttpResponse.json({ consoles: [] }),
    ),
    http.get(`${api}/collections/1/games`, () =>
      HttpResponse.json({ games: [] }),
    ),
    http.get(`${api}/collections/1/links`, () =>
      HttpResponse.json({ links: [] }),
    ),
    http.get(`${api}/console-labels`, () => HttpResponse.json({ labels: [] })),
  )
}

describe("collection counts in the sidebar", () => {
  it("shows a count for each item type the API sends", async () => {
    signIn()
    server.use(
      http.get(`${api}/collections/item-counts`, () =>
        HttpResponse.json({
          collections: [
            {
              collection_id: 1,
              counts: [
                { type: "game", count: 2, wanted_count: 0 },
                { type: "console", count: 1, wanted_count: 0 },
                { type: "book", count: 0, wanted_count: 0 },
              ],
            },
          ],
        }),
      ),
    )

    renderApp("/")

    expect(await screen.findByText("2 games")).toBeInTheDocument()
    expect(screen.getByText("1 console")).toBeInTheDocument()
    expect(screen.getByText("0 books")).toBeInTheDocument()
  })

  it("says when the counts could not load", async () => {
    signIn()
    server.use(
      http.get(`${api}/collections/item-counts`, () =>
        HttpResponse.json({ detail: "Could not load" }, { status: 500 }),
      ),
    )

    renderApp("/")

    expect(
      await screen.findByText("Stats unavailable: Could not load"),
    ).toBeInTheDocument()
  })
})
