import { queryOptions } from "@tanstack/react-query"

import type { CollectionItemCounts } from "@/types/items"
import { apiRequest } from "./client"

export const itemCountKeys = {
  all: ["item-counts"] as const,
}

export const itemCountsApi = {
  list: () =>
    apiRequest<{ collections: CollectionItemCounts[] }>(
      "/collections/item-counts",
    ),
}

export const collectionItemCountsQueryOptions = () =>
  queryOptions({
    queryKey: itemCountKeys.all,
    queryFn: itemCountsApi.list,
  })
