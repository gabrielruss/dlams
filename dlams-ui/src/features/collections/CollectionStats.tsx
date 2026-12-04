import type { Collection } from "@/types/collections"
import { itemTypeNames } from "@/types/items"
import { countText } from "./countText"
import useCollectionItemCounts from "./hooks/useCollectionItemCounts"

interface CollectionStatsProps {
  collection: Collection
}

function CollectionStats({ collection }: CollectionStatsProps) {
  const { collectionItemCounts, isPending, isError, error } =
    useCollectionItemCounts(collection.id)

  if (!collectionItemCounts) {
    return (
      <span
        className={
          isError ? "text-xs text-destructive" : "text-xs text-muted-foreground"
        }
        role={isError ? "alert" : undefined}
      >
        {isPending
          ? "Loading stats..."
          : error
            ? `Stats unavailable: ${error.message}`
            : "Stats unavailable"}
      </span>
    )
  }

  return (
    <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
      {collectionItemCounts.map(({ type, count }) => (
        <span key={type}>{countText(count, itemTypeNames[type])}</span>
      ))}
    </span>
  )
}

export default CollectionStats
