import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import type { Collection } from "@/types/collections"
import { itemTypeNames, type CountNames } from "@/types/items"
import { countText } from "./countText"
import useCollectionItemCounts from "./hooks/useCollectionItemCounts"
import useCollectionLinks from "./hooks/useCollectionLinks"

const shareLinkNames: CountNames = { one: "share link", many: "share links" }
const wishlistItemNames: CountNames = {
  one: "wishlist item",
  many: "wishlist items",
}

interface DeleteCollectionConfirmProps {
  collection: Collection
  isDeleting: boolean
  error: Error | null
  onDelete: () => void
  onKeep: () => void
}

function contentsMessage(
  isCounting: boolean,
  countsLoaded: boolean,
  contents: string,
) {
  if (isCounting) return "Counting what goes with it..."
  if (!countsLoaded) {
    return "We couldn't count what goes with it, but all of its items and share links are deleted too."
  }
  return contents ? `This also deletes ${contents}.` : "It's empty."
}

function DeleteCollectionConfirm({
  collection,
  isDeleting,
  error,
  onDelete,
  onKeep,
}: DeleteCollectionConfirmProps) {
  const { collectionItemCounts, isPending: itemCountsPending } =
    useCollectionItemCounts(collection.id)
  const {
    links,
    isPending: linksPending,
    isError: linksFailed,
  } = useCollectionLinks(collection.id)
  const isCounting = itemCountsPending || linksPending
  const countsLoaded = collectionItemCounts !== undefined && !linksFailed

  const itemCounts = collectionItemCounts ?? []
  const countTexts = itemCounts
    .filter(({ count }) => count > 0)
    .map(({ type, count }) => countText(count, itemTypeNames[type]))

  const wantedCount = itemCounts.reduce(
    (total, { wanted_count }) => total + wanted_count,
    0,
  )
  if (wantedCount > 0) {
    countTexts.push(countText(wantedCount, wishlistItemNames))
  }

  if (links.length > 0) {
    countTexts.push(countText(links.length, shareLinkNames))
  }

  const contents = new Intl.ListFormat("en").format(countTexts)

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <p className="text-sm">
        Delete {collection.name}?{" "}
        {contentsMessage(isCounting, countsLoaded, contents)} This can't be
        undone.
      </p>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="destructive"
          disabled={isDeleting || isCounting}
          onClick={onDelete}
        >
          {isDeleting ? "Deleting..." : "Delete collection"}
        </Button>
        <Button type="button" variant="outline" onClick={onKeep}>
          Keep collection
        </Button>
      </div>
    </div>
  )
}

export default DeleteCollectionConfirm
