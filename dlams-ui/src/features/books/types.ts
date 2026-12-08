import type { ItemStatus } from "@/types/items"

export const bookFormats = ["Hardcover", "Paperback"] as const

export type BookFormat = (typeof bookFormats)[number]

export interface BookRecord {
  id: number
  status: ItemStatus
  title: string
  author_id: number
  author: string
  edition: string | null
  format: BookFormat | null
  finished_reading: string | null
}

export interface BookCreate {
  status: ItemStatus
  title: string
  author: string
  edition: string | null
  format: BookFormat | null
  finished_reading: string | null
}

export interface Author {
  id: number
  name: string
}
