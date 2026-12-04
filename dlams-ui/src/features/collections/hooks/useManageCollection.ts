import { useMutation, useQueryClient } from "@tanstack/react-query"

import {
  collectionKeys,
  collectionsApi,
} from "@/features/collections/api/collections"
import { authorKeys } from "@/features/books/api/authors"
import { consoleLabelKeys } from "@/features/video-games/api/consoleLabels"
import { itemKeys } from "@/lib/api/items"
import { itemCountKeys } from "@/lib/api/itemCounts"

function useManageCollection(collectionId: number) {
  const queryClient = useQueryClient()

  const renameMutation = useMutation({
    mutationFn: (name: string) =>
      collectionsApi.update(collectionId, { name: name.trim() }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: collectionKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: itemKeys.all }),
      ]),
  })

  const deleteMutation = useMutation({
    mutationFn: () => collectionsApi.delete(collectionId),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: collectionKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: itemCountKeys.all }),
        queryClient.invalidateQueries({ queryKey: itemKeys.all }),
        queryClient.invalidateQueries({ queryKey: consoleLabelKeys.all }),
        queryClient.invalidateQueries({ queryKey: authorKeys.all }),
      ]),
  })

  return { renameMutation, deleteMutation }
}

export default useManageCollection
