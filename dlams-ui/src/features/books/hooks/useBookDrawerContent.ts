import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"

import { booksApi } from "@/features/books/api/books"
import { bookFormSchema, type BookFormValues } from "@/features/books/schemas"
import type { BookCreate, BookRecord } from "@/features/books/types"
import { setFieldErrorsFromApi } from "@/lib/formErrors"
import { invalidateBookCollection } from "../invalidateBookCollection"

interface UseBookDrawerContentOptions {
  collectionId: number
  openedBook: BookRecord | undefined
  onClose: () => void
}

const emptyBookFormValues: BookFormValues = {
  title: "",
  author: "",
  edition: "",
  format: "Paperback",
  finishedReading: "",
}

const bookFormValues = (book: BookRecord): BookFormValues => ({
  title: book.title,
  author: book.author,
  edition: book.edition ?? "",
  format: book.format ?? emptyBookFormValues.format,
  finishedReading: book.finished_reading ?? "",
})

function useBookDrawerContent({
  collectionId,
  openedBook,
  onClose,
}: UseBookDrawerContentOptions) {
  const queryClient = useQueryClient()
  const [shownBook, setShownBook] = useState(openedBook)
  if (openedBook && openedBook !== shownBook) setShownBook(openedBook)

  const [isEditing, setIsEditing] = useState(false)
  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookFormSchema),
    defaultValues: emptyBookFormValues,
  })

  const saveMutation = useMutation({
    mutationFn: ({ id, data }: { id: number | null; data: BookCreate }) =>
      id === null
        ? booksApi.create(collectionId, data)
        : booksApi.update(collectionId, id, data),
    onSuccess: () => invalidateBookCollection(queryClient, collectionId),
  })
  const deleteMutation = useMutation({
    mutationFn: (bookId: number) => booksApi.delete(collectionId, bookId),
    onSuccess: () => invalidateBookCollection(queryClient, collectionId),
  })

  const clearErrors = () => {
    saveMutation.reset()
    deleteMutation.reset()
  }

  const startEditing = () => {
    if (shownBook === undefined) return
    form.reset(bookFormValues(shownBook))
    clearErrors()
    setIsEditing(true)
  }

  const leaveForm = () => {
    if (shownBook === undefined) {
      onClose()
      return
    }
    clearErrors()
    setIsEditing(false)
  }

  const saveBook = (values: BookFormValues) => {
    const data: BookCreate = {
      status: shownBook?.status ?? "owned",
      title: values.title,
      author: values.author,
      edition: values.edition || null,
      format: values.format,
      finished_reading: values.finishedReading || null,
    }
    saveMutation.mutate(
      { id: shownBook?.id ?? null, data },
      {
        onSuccess: leaveForm,
        onError: (error) =>
          setFieldErrorsFromApi(form, error, {
            finished_reading: "finishedReading",
          }),
      },
    )
  }

  const deleteBook = (book: BookRecord) => {
    if (!window.confirm(`Delete "${book.title}"? This cannot be undone.`))
      return
    deleteMutation.reset()
    deleteMutation.mutate(book.id, { onSuccess: onClose })
  }

  return {
    form,
    shownBook,
    isEditing,
    formError: saveMutation.error?.message ?? null,
    deleteError: deleteMutation.error?.message ?? null,
    isDeleting: deleteMutation.isPending,
    isSaving: saveMutation.isPending,
    startEditing,
    leaveForm,
    saveBook,
    deleteBook,
  }
}

export default useBookDrawerContent
