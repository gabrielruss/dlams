import type { QueryClient } from "@tanstack/react-query"

import { authorKeys } from "@/features/books/api/authors"
import { bookKeys } from "@/features/books/api/books"
import { itemCountKeys } from "@/lib/api/itemCounts"
import { itemKeys } from "@/lib/api/items"

export async function invalidateBookCollection(
  queryClient: QueryClient,
  collectionId: number,
) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: bookKeys.list(collectionId) }),
    queryClient.invalidateQueries({ queryKey: authorKeys.all }),
    queryClient.invalidateQueries({ queryKey: itemCountKeys.all }),
    queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  ])
}
