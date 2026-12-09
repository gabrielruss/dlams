import useItemDrawer from "@/hooks/useItemDrawer"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { BookRecord } from "@/features/books/types"
import type { ItemStatus } from "@/types/items"
import BookDrawer from "./BookDrawer"
import BookList from "./BookList"
import useAuthors from "./hooks/useAuthors"

interface BookManagerProps {
  collectionId: number
  books: BookRecord[]
  status: ItemStatus
  canWrite: boolean
}

const bookCardText = {
  owned: { title: "Books", addButton: "Add book", emptyMessage: undefined },
  wanted: {
    title: "Wanted books",
    addButton: "Add wanted book",
    emptyMessage: "No wanted books yet.",
  },
}

function BookManager({
  collectionId,
  books,
  status,
  canWrite,
}: BookManagerProps) {
  const {
    openedItem: openedBook,
    isDrawerOpen,
    open: openBook,
    startAdding,
    close,
  } = useItemDrawer({ type: "book", items: books })
  const { authors } = useAuthors(canWrite)
  const authorNames = authors.map((author) => author.name)
  const { title, addButton, emptyMessage } = bookCardText[status]

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="text-xl">
          {title}
        </CardTitle>
        {canWrite && (
          <CardAction>
            <Button type="button" onClick={startAdding}>
              {addButton}
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {canWrite && (
        <BookDrawer
          collectionId={collectionId}
          isOpen={isDrawerOpen}
          openedBook={openedBook}
          addedBookStatus={status}
          authorOptions={authorNames}
          onClose={close}
        />
      )}
      <CardContent>
        <BookList
          books={books}
          emptyMessage={emptyMessage}
          onSelect={canWrite ? openBook : undefined}
        />
      </CardContent>
    </Card>
  )
}

export default BookManager
