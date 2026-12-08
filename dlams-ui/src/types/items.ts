export const itemStatuses = ["owned", "wanted"] as const

export type ItemStatus = (typeof itemStatuses)[number]

export const itemTypes = ["console", "game", "book"] as const

export type ItemType = (typeof itemTypes)[number]

export interface OwnedItem {
  type: ItemType
  id: number
  collection_id: number
  collection_name: string
  status: ItemStatus
  title: string
  keywords: string[]
  details: string[]
}

export interface ItemCount {
  type: ItemType
  count: number
  wanted_count: number
}

export interface CollectionItemCounts {
  collection_id: number
  counts: ItemCount[]
}

export interface CountNames {
  one: string
  many: string
}

export const itemTypeNames: Record<ItemType, CountNames> = {
  console: { one: "console", many: "consoles" },
  game: { one: "game", many: "games" },
  book: { one: "book", many: "books" },
}
