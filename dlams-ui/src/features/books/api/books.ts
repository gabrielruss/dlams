import { queryOptions } from "@tanstack/react-query"

import type { BookCreate, BookRecord } from "@/features/books/types"
import { apiRequest } from "@/lib/api/client"

export const bookKeys = {
  all: ["books"] as const,
  lists: () => [...bookKeys.all, "list"] as const,
  list: (collectionId: number) =>
    [...bookKeys.lists(), { collectionId }] as const,
}

export const booksApi = {
  list: (collectionId: number) =>
    apiRequest<{ books: BookRecord[] }>(`/collections/${collectionId}/books`),
  create: (collectionId: number, data: BookCreate) =>
    apiRequest<BookRecord>(`/collections/${collectionId}/books`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  update: (collectionId: number, bookId: number, data: BookCreate) =>
    apiRequest<BookRecord>(`/collections/${collectionId}/books/${bookId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  delete: (collectionId: number, bookId: number) =>
    apiRequest<void>(`/collections/${collectionId}/books/${bookId}`, {
      method: "DELETE",
    }),
}

export const bookListQueryOptions = (collectionId: number) =>
  queryOptions({
    queryKey: bookKeys.list(collectionId),
    queryFn: () => booksApi.list(collectionId),
  })
