import { useQuery } from "@tanstack/react-query"

import { collectionItemCountsQueryOptions } from "@/lib/api/itemCounts"

function useCollectionItemCounts(collectionId: number) {
  const { data, isPending, isError, error } = useQuery({
    ...collectionItemCountsQueryOptions(),
    select: ({ collections }) =>
      collections.find(
        (collection) => collection.collection_id === collectionId,
      )?.counts,
  })

  return { collectionItemCounts: data, isPending, isError, error }
}

export default useCollectionItemCounts
