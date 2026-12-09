import type { RefObject } from "react"

import DrawerBody from "@/components/DrawerBody"
import DrawerTitleBar from "@/components/DrawerTitleBar"
import ItemActions from "@/components/ItemActions"
import type { BookRecord } from "@/features/books/types"
import type { ItemStatus } from "@/types/items"
import BookDetails from "./BookDetails"
import BookForm from "./BookForm"
import useBookDrawerContent from "./hooks/useBookDrawerContent"

interface BookDrawerContentProps {
  collectionId: number
  openedBook: BookRecord | undefined
  addedBookStatus: ItemStatus
  authorOptions: string[]
  titleInputRef: RefObject<HTMLInputElement | null>
  onClose: () => void
}

function formTitle(
  isEditing: boolean,
  isWanted: boolean,
  isMarkingOwned: boolean,
) {
  if (isMarkingOwned) return "Add book to collection"
  if (isEditing) return "Edit book"
  return isWanted ? "Add book to wishlist" : "Add book"
}

function BookDrawerContent({
  collectionId,
  openedBook,
  addedBookStatus,
  authorOptions,
  titleInputRef,
  onClose,
}: BookDrawerContentProps) {
  const {
    form,
    shownBook,
    isWanted,
    isMarkingOwned,
    isEditing,
    formError,
    deleteError,
    isDeleting,
    isSaving,
    startEditing,
    startMarkingOwned,
    leaveForm,
    saveBook,
    deleteBook,
  } = useBookDrawerContent({
    collectionId,
    openedBook,
    addedBookStatus,
    onClose,
  })
  const viewedBook = isEditing ? undefined : shownBook

  return (
    <>
      <DrawerTitleBar
        title={
          viewedBook?.title ??
          formTitle(shownBook !== undefined, isWanted, isMarkingOwned)
        }
      />
      {viewedBook ? (
        <DrawerBody>
          <ItemActions
            typeName="book"
            isDeleting={isDeleting}
            deleteError={deleteError}
            onEdit={startEditing}
            onMarkOwned={isWanted ? startMarkingOwned : undefined}
            onDelete={() => deleteBook(viewedBook)}
          />
          <BookDetails book={viewedBook} />
        </DrawerBody>
      ) : (
        <BookForm
          form={form}
          isWanted={isWanted}
          authorOptions={authorOptions}
          isSaving={isSaving}
          focusTitleOnMount={shownBook !== undefined}
          titleInputRef={titleInputRef}
          formError={formError}
          onSave={saveBook}
          onCancel={leaveForm}
        />
      )}
    </>
  )
}

export default BookDrawerContent
