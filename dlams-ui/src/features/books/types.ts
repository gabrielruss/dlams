export const bookFormats = ["Hardcover", "Paperback"] as const

export type BookFormat = (typeof bookFormats)[number]

export interface BookRecord {
  id: number
  title: string
  author_id: number
  author: string
  edition: string | null
  format: BookFormat
  finished_reading: string | null
}

export interface BookCreate {
  title: string
  author: string
  edition: string | null
  format: BookFormat
  finished_reading: string | null
}

export interface Author {
  id: number
  name: string
}
