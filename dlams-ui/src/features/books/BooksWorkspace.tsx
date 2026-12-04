import CollectionNotices from "@/components/CollectionNotices"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Collection } from "@/types/collections"
import BookList from "./BookList"
import useBooks from "./hooks/useBooks"

interface BooksWorkspaceProps {
  collection: Collection
}

function BooksWorkspace({ collection }: BooksWorkspaceProps) {
  const { books, isPending, error } = useBooks(collection.id)

  if (isPending) return <p>Loading collection items...</p>

  return (
    <div className="flex flex-col gap-6">
      <CollectionNotices collection={collection} />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="text-xl">
            Books
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BookList books={books} />
        </CardContent>
      </Card>
    </div>
  )
}

export default BooksWorkspace
