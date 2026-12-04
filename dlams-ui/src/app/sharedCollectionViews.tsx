import type { ReactNode } from "react"

import type { SharedCollection } from "@/features/collections/api/sharedCollections"
import BookSharedItems from "@/features/books/BookSharedItems"
import VideoGameSharedItems from "@/features/video-games/VideoGameSharedItems"
import type { CollectionType } from "@/types/collections"
import type { ItemCount } from "@/types/items"

interface SharedItemsOptions {
  sharedCollection: SharedCollection
  query: string
  renderSearch: (shownCount: number, totalCount: number) => ReactNode
}

interface SharedCollectionView {
  itemCounts: (sharedCollection: SharedCollection) => ItemCount[]
  renderItems: (options: SharedItemsOptions) => ReactNode
}

export const sharedCollectionViews: Record<
  CollectionType,
  SharedCollectionView
> = {
  video_game: {
    itemCounts: (sharedCollection) => [
      { type: "game", count: sharedCollection.games.length },
      { type: "console", count: sharedCollection.consoles.length },
    ],
    renderItems: ({ sharedCollection, query, renderSearch }) => (
      <VideoGameSharedItems
        consoles={sharedCollection.consoles}
        games={sharedCollection.games}
        query={query}
        renderSearch={renderSearch}
      />
    ),
  },
  book: {
    itemCounts: (sharedCollection) => [
      { type: "book", count: sharedCollection.books.length },
    ],
    renderItems: ({ sharedCollection, query, renderSearch }) => (
      <BookSharedItems
        books={sharedCollection.books}
        query={query}
        renderSearch={renderSearch}
      />
    ),
  },
}
