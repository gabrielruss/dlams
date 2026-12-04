import { Alert, AlertDescription } from "@/components/ui/alert"
import { useCurrentUser } from "@/hooks/useAuthQueries"
import { canWriteCollection, isSandbox } from "@/lib/permissions"
import type { Collection } from "@/types/collections"

interface CollectionNoticesProps {
  collection: Collection
}

function CollectionNotices({ collection }: CollectionNoticesProps) {
  const { currentUser } = useCurrentUser()

  return (
    <>
      {isSandbox(currentUser) && (
        <Alert role="note">
          <AlertDescription>
            You are in a demo session. It ends after 30 minutes; anything you
            share stays viewable by link for 7 days, then it is deleted.
          </AlertDescription>
        </Alert>
      )}
      {!canWriteCollection(collection.access) && (
        <Alert role="note">
          <AlertDescription>This collection is read-only.</AlertDescription>
        </Alert>
      )}
    </>
  )
}

export default CollectionNotices
