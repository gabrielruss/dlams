import { useRef } from "react"

import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { BookRecord } from "@/features/books/types"
import type { ItemStatus } from "@/types/items"
import BookDrawerContent from "./BookDrawerContent"

interface BookDrawerProps {
  collectionId: number
  isOpen: boolean
  openedBook: BookRecord | undefined
  addedBookStatus: ItemStatus
  authorOptions: string[]
  onClose: () => void
}

function BookDrawer({
  collectionId,
  isOpen,
  openedBook,
  addedBookStatus,
  authorOptions,
  onClose,
}: BookDrawerProps) {
  const bookTitleInputRef = useRef<HTMLInputElement>(null)

  return (
    <Drawer
      open={isOpen}
      swipeDirection="right"
      onOpenChange={(open: boolean) => {
        if (!open) onClose()
      }}
    >
      <DrawerContent initialFocus={bookTitleInputRef}>
        <BookDrawerContent
          collectionId={collectionId}
          openedBook={openedBook}
          addedBookStatus={addedBookStatus}
          authorOptions={authorOptions}
          titleInputRef={bookTitleInputRef}
          onClose={onClose}
        />
      </DrawerContent>
    </Drawer>
  )
}

export default BookDrawer
