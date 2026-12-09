import { apiRequest } from "./client"
import { queryOptions } from "@tanstack/react-query"
import type { UserItem } from "@/types/items"

export const itemKeys = {
  all: ["items"] as const,
  user: () => [...itemKeys.all, "user"] as const,
}

export const itemsApi = {
  listUserItems: () => apiRequest<{ items: UserItem[] }>("/items"),
}

export const userItemsQueryOptions = () =>
  queryOptions({
    queryKey: itemKeys.user(),
    queryFn: itemsApi.listUserItems,
  })
