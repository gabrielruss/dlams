import type { RefObject } from "react"

import DrawerBody from "@/components/DrawerBody"
import DrawerTitleBar from "@/components/DrawerTitleBar"
import ItemActions from "@/components/ItemActions"
import type { BookRecord } from "@/features/books/types"
import BookDetails from "./BookDetails"
import BookForm from "./BookForm"
import useBookDrawerContent from "./hooks/useBookDrawerContent"

interface BookDrawerContentProps {
  collectionId: number
  openedBook: BookRecord | undefined
  authorOptions: string[]
  titleInputRef: RefObject<HTMLInputElement | null>
  onClose: () => void
}

function BookDrawerContent({
  collectionId,
  openedBook,
  authorOptions,
  titleInputRef,
  onClose,
}: BookDrawerContentProps) {
  const {
    form,
    shownBook,
    isEditing,
    formError,
    deleteError,
    isDeleting,
    isSaving,
    startEditing,
    leaveForm,
    saveBook,
    deleteBook,
  } = useBookDrawerContent({ collectionId, openedBook, onClose })
  const viewedBook = isEditing ? undefined : shownBook

  return (
    <>
      <DrawerTitleBar
        title={viewedBook?.title ?? (shownBook ? "Edit book" : "Add book")}
      />
      {viewedBook ? (
        <DrawerBody>
          <ItemActions
            typeName="book"
            isDeleting={isDeleting}
            deleteError={deleteError}
            onEdit={startEditing}
            onDelete={() => deleteBook(viewedBook)}
          />
          <BookDetails book={viewedBook} />
        </DrawerBody>
      ) : (
        <BookForm
          form={form}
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
