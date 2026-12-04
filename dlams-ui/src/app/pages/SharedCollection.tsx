import { useState } from "react"
import { useParams } from "react-router-dom"

import PageShell from "@/app/PageShell"
import SidebarFrame from "@/app/SidebarFrame"
import { sharedCollectionViews } from "@/app/sharedCollectionViews"
import PageHeading from "@/components/PageHeading"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { countText } from "@/features/collections/countText"
import useSharedCollection from "@/features/collections/hooks/useSharedCollection"
import SearchField from "@/features/search/SearchField"
import { collectionTypeNames } from "@/types/collections"
import { type ItemCount, itemTypeNames } from "@/types/items"

function matchSummary(query: string, shown: number, total: number) {
  const typed = query.trim()
  if (!typed) return ""
  if (shown === 0) return `Nothing matches "${typed}".`
  return `${shown} of ${total} ${total === 1 ? "item" : "items"} match`
}

function SharedItemCounts({ itemCounts }: { itemCounts: ItemCount[] }) {
  return (
    <span className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
      {itemCounts.map(({ type, count }) => (
        <span key={type}>{countText(count, itemTypeNames[type])}</span>
      ))}
    </span>
  )
}

function SharedCollection() {
  const { token = "" } = useParams()
  const { sharedCollection, isPending, error } = useSharedCollection(token)
  const [query, setQuery] = useState("")
  const sharedView = sharedCollection
    ? sharedCollectionViews[sharedCollection.type]
    : undefined
  const itemCounts =
    sharedCollection && sharedView
      ? sharedView.itemCounts(sharedCollection)
      : []

  const renderSearch = (shownCount: number, totalCount: number) => (
    <div role="search" className="flex flex-col gap-2">
      <SearchField
        label="Search this collection"
        value={query}
        onChange={setQuery}
        onEscape={() => setQuery("")}
      />
      <p role="status" className="text-sm text-muted-foreground">
        {matchSummary(query, shownCount, totalCount)}
      </p>
    </div>
  )

  return (
    <>
      <meta name="robots" content="noindex" />
      <meta name="referrer" content="no-referrer" />
      <PageShell
        sidebar={
          <SidebarFrame label="Shared collection">
            {sharedCollection && (
              <div className="flex flex-col gap-1 p-4">
                <p className="font-medium">{sharedCollection.name}</p>
                <p className="text-xs text-muted-foreground">
                  {collectionTypeNames[sharedCollection.type]}
                </p>
                <SharedItemCounts itemCounts={itemCounts} />
              </div>
            )}
          </SidebarFrame>
        }
      >
        {isPending ? (
          <p>Loading collection...</p>
        ) : !sharedCollection || !sharedView ? (
          <>
            <PageHeading>Nothing to see here</PageHeading>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error.message}</AlertDescription>
              </Alert>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <PageHeading>{sharedCollection.name}</PageHeading>
              <div className="md:hidden">
                <SharedItemCounts itemCounts={itemCounts} />
              </div>
            </div>
            <Alert role="note">
              <AlertDescription>
                You're looking at someone's stuff. This view is read-only.
              </AlertDescription>
            </Alert>
            {sharedView.renderItems({ sharedCollection, query, renderSearch })}
          </>
        )}
      </PageShell>
    </>
  )
}

export default SharedCollection
