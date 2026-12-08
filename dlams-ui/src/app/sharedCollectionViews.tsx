import type { ReactNode } from "react"

import type { SharedCollection } from "@/features/collections/api/sharedCollections"
import BookSharedItems from "@/features/books/BookSharedItems"
import VideoGameSharedItems from "@/features/video-games/VideoGameSharedItems"
import type { CollectionType } from "@/types/collections"
import { itemsWithStatus } from "@/lib/itemStatus"
import type { ItemCount, ItemStatus } from "@/types/items"

interface SharedItemsOptions {
  sharedCollection: SharedCollection
  query: string
  renderSearch: (shownCount: number, totalCount: number) => ReactNode
}

interface SharedCollectionView {
  itemCounts: (sharedCollection: SharedCollection) => ItemCount[]
  renderItems: (options: SharedItemsOptions) => ReactNode
}

function itemCountByStatus(
  type: ItemCount["type"],
  items: { status: ItemStatus }[],
): ItemCount {
  return {
    type,
    count: itemsWithStatus(items, "owned").length,
    wanted_count: itemsWithStatus(items, "wanted").length,
  }
}

export const sharedCollectionViews: Record<
  CollectionType,
  SharedCollectionView
> = {
  video_game: {
    itemCounts: (sharedCollection) => [
      itemCountByStatus("game", sharedCollection.games),
      itemCountByStatus("console", sharedCollection.consoles),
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
      itemCountByStatus("book", sharedCollection.books),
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
