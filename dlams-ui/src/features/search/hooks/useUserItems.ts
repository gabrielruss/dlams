import { useQuery } from "@tanstack/react-query"

import { userItemsQueryOptions } from "@/lib/api/items"

function useUserItems() {
  const { data, isPending, isError, error } = useQuery(userItemsQueryOptions())

  return { userItems: data?.items ?? [], isPending, isError, error }
}

export default useUserItems
