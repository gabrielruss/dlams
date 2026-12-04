import { useQuery } from "@tanstack/react-query"

import { bookListQueryOptions } from "@/features/books/api/books"

function useBooks(collectionId: number) {
  const { data, isPending, isError, error } = useQuery(
    bookListQueryOptions(collectionId),
  )

  return { books: data?.books ?? [], isPending, isError, error }
}

export default useBooks
