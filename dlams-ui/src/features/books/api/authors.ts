import { queryOptions } from "@tanstack/react-query"

import type { Author } from "@/features/books/types"
import { apiRequest } from "@/lib/api/client"

export const authorKeys = {
  all: ["authors"] as const,
}

export const authorsApi = {
  list: () => apiRequest<{ authors: Author[] }>("/authors"),
}

export const authorListQueryOptions = () =>
  queryOptions({
    queryKey: authorKeys.all,
    queryFn: authorsApi.list,
  })
