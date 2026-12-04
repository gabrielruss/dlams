import { useQuery } from "@tanstack/react-query"

import { authorListQueryOptions } from "@/features/books/api/authors"

function useAuthors(enabled: boolean) {
  const { data, isPending, isError, error } = useQuery({
    ...authorListQueryOptions(),
    enabled,
  })

  return { authors: data?.authors ?? [], isPending, isError, error }
}

export default useAuthors
