import CollectionNotices from "@/components/CollectionNotices"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { itemsWithStatus } from "@/lib/itemStatus"
import { canWriteCollection } from "@/lib/permissions"
import type { Collection } from "@/types/collections"
import BookManager from "./BookManager"
import useBooks from "./hooks/useBooks"

interface BooksWorkspaceProps {
  collection: Collection
}

function BooksWorkspace({ collection }: BooksWorkspaceProps) {
  const { books, isPending, error } = useBooks(collection.id)
  const canWrite = canWriteCollection(collection.access)

  if (isPending) return <p>Loading collection items...</p>

  return (
    <div className="flex flex-col gap-6">
      <CollectionNotices collection={collection} />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <BookManager
        collectionId={collection.id}
        books={itemsWithStatus(books, "wanted")}
        status="wanted"
        canWrite={canWrite}
      />
      <BookManager
        collectionId={collection.id}
        books={itemsWithStatus(books, "owned")}
        status="owned"
        canWrite={canWrite}
      />
    </div>
  )
}

export default BooksWorkspace
