import { useRef } from "react"

import useItemDrawer from "@/hooks/useItemDrawer"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { BookRecord } from "@/features/books/types"
import BookDrawerContent from "./BookDrawerContent"
import BookList from "./BookList"
import useAuthors from "./hooks/useAuthors"

interface BookManagerProps {
  collectionId: number
  books: BookRecord[]
  canWrite: boolean
}

function BookManager({ collectionId, books, canWrite }: BookManagerProps) {
  const {
    openedItem: openedBook,
    isDrawerOpen,
    open: openBook,
    startAdding,
    close,
  } = useItemDrawer({ type: "book", items: books })
  const { authors } = useAuthors(canWrite)
  const authorNames = authors.map((author) => author.name)
  const bookTitleInputRef = useRef<HTMLInputElement>(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle role="heading" aria-level={2} className="text-xl">
          Books
        </CardTitle>
        {canWrite && (
          <CardAction>
            <Button type="button" onClick={startAdding}>
              Add book
            </Button>
          </CardAction>
        )}
      </CardHeader>
      {canWrite && (
        <Drawer
          open={isDrawerOpen}
          swipeDirection="right"
          onOpenChange={(open: boolean) => {
            if (!open) close()
          }}
        >
          <DrawerContent initialFocus={bookTitleInputRef}>
            <BookDrawerContent
              collectionId={collectionId}
              openedBook={openedBook}
              authorOptions={authorNames}
              titleInputRef={bookTitleInputRef}
              onClose={close}
            />
          </DrawerContent>
        </Drawer>
      )}
      <CardContent>
        <BookList books={books} onSelect={canWrite ? openBook : undefined} />
      </CardContent>
    </Card>
  )
}

export default BookManager
