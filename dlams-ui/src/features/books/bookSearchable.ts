import type { BookRecord } from "@/features/books/types"

export const bookSearchable = (book: BookRecord) => ({
  title: book.title,
  keywords: book.edition ? [book.author, book.edition] : [book.author],
})
