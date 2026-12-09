import { useMemo } from "react"

import ListRow from "@/components/ListRow"
import PageHeading from "@/components/PageHeading"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { UserItem } from "@/types/items"
import { buildSearchEntries, searchEntries } from "@/lib/searchEntries"
import useUserItems from "./hooks/useUserItems"
import useSearchMode from "@/hooks/useSearchMode"

const MAX_RESULTS = 50

function resultSummary(total: number, query: string) {
  const typed = query.trim()
  if (total === 0) {
    return typed ? `Nothing matches "${typed}".` : "You have no items yet."
  }
  if (total > MAX_RESULTS) {
    return typed
      ? `Showing ${MAX_RESULTS} of ${total} results`
      : `Showing ${MAX_RESULTS} of ${total}, type to narrow`
  }
  return total === 1 ? "1 result" : `${total} results`
}

function detailLine(item: UserItem) {
  return [...item.keywords, ...item.details, item.collection_name].join(" · ")
}

function SearchResults() {
  const { query, close, openItem } = useSearchMode()
  const { userItems, isPending, isError, error } = useUserItems()
  const entries = useMemo(
    () => buildSearchEntries(userItems, (item) => item),
    [userItems],
  )
  const results = useMemo(() => searchEntries(entries, query), [entries, query])

  return (
    <section className="flex flex-col gap-6 duration-200 animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <PageHeading>Results in all collections</PageHeading>
          <p role="status" className="text-sm text-muted-foreground">
            {isPending
              ? "Loading items..."
              : isError
                ? ""
                : resultSummary(results.length, query)}
          </p>
        </div>
        <Button variant="outline" type="button" onClick={close}>
          Close search
        </Button>
      </header>
      {isError && (
        <Alert variant="destructive">
          <AlertDescription>{error?.message}</AlertDescription>
        </Alert>
      )}
      {results.length > 0 && (
        <ul aria-label="Search results" className="divide-y">
          {results.slice(0, MAX_RESULTS).map((item) => (
            <li key={`${item.type}-${item.id}`}>
              <ListRow
                title={item.title}
                badge={
                  item.status === "wanted" && (
                    <Badge className="bg-red text-white">Wishlist</Badge>
                  )
                }
                onSelect={() => openItem(item)}
              >
                {detailLine(item)}
              </ListRow>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SearchResults
