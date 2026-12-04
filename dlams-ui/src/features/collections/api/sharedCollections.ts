import { apiRequest } from "@/lib/api/client"
import { queryOptions } from "@tanstack/react-query"
import type { CollectionType } from "@/types/collections"
import type { BookRecord } from "@/features/books/types"
import type { ConsoleRecord, GameRecord } from "@/features/video-games/types"

export interface SharedCollection {
  name: string
  type: CollectionType
  consoles: ConsoleRecord[]
  games: GameRecord[]
  books: BookRecord[]
}

export const sharedCollectionQueryOptions = (token: string) =>
  queryOptions({
    queryKey: ["shared-collection", token],
    queryFn: () => apiRequest<SharedCollection>(`/shared/${token}`),
    retry: false,
  })
