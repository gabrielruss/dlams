import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"

import { consolesApi } from "@/features/video-games/api/consoles"
import {
  consoleFormSchema,
  type ConsoleFormValues,
} from "@/features/video-games/schemas"
import type { ConsoleCreate, ConsoleRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import { setFieldErrorsFromApi } from "@/lib/formErrors"
import { invalidateVideoGameCollection } from "../invalidateVideoGameCollection"

interface UseConsoleDrawerContentOptions {
  collectionId: number
  openedConsole: ConsoleRecord | undefined
  addedConsoleStatus: ItemStatus
  onClose: () => void
}

const emptyConsoleFormValues: ConsoleFormValues = {
  label: "",
  edition: "",
  condition: "Loose",
}

const consoleFormValues = (
  consoleRecord: ConsoleRecord,
): ConsoleFormValues => ({
  label: consoleRecord.label,
  edition: consoleRecord.edition ?? "",
  condition: consoleRecord.condition ?? emptyConsoleFormValues.condition,
})

function useConsoleDrawerContent({
  collectionId,
  openedConsole,
  addedConsoleStatus,
  onClose,
}: UseConsoleDrawerContentOptions) {
  const queryClient = useQueryClient()
  const [shownConsole, setShownConsole] = useState(openedConsole)
  if (openedConsole && openedConsole !== shownConsole)
    setShownConsole(openedConsole)

  const [isMarkingOwned, setIsMarkingOwned] = useState(false)
  const status = isMarkingOwned
    ? "owned"
    : (shownConsole?.status ?? addedConsoleStatus)
  const isWanted = status === "wanted"
  const [isEditing, setIsEditing] = useState(false)
  const form = useForm<ConsoleFormValues>({
    resolver: zodResolver(consoleFormSchema),
    defaultValues: emptyConsoleFormValues,
  })

  const saveMutation = useMutation({
    mutationFn: ({ id, data }: { id: number | null; data: ConsoleCreate }) =>
      id === null
        ? consolesApi.create(collectionId, data)
        : consolesApi.update(collectionId, id, data),
    onSuccess: () => {
      onClose()
      return invalidateVideoGameCollection(queryClient, collectionId)
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (consoleId: number) =>
      consolesApi.delete(collectionId, consoleId),
    onSuccess: () => invalidateVideoGameCollection(queryClient, collectionId),
  })

  const clearErrors = () => {
    saveMutation.reset()
    deleteMutation.reset()
  }

  const startEditing = () => {
    if (shownConsole === undefined) return
    form.reset(consoleFormValues(shownConsole))
    clearErrors()
    setIsEditing(true)
  }

  const leaveForm = () => {
    if (shownConsole === undefined) {
      onClose()
      return
    }
    clearErrors()
    setIsEditing(false)
    setIsMarkingOwned(false)
  }

  const startMarkingOwned = () => {
    startEditing()
    setIsMarkingOwned(true)
  }

  const saveConsole = (values: ConsoleFormValues) => {
    const data: ConsoleCreate = {
      status,
      label: values.label,
      edition: values.edition || null,
      condition: isWanted ? null : values.condition,
    }
    saveMutation.mutate(
      { id: shownConsole?.id ?? null, data },
      {
        onError: (error) => setFieldErrorsFromApi(form, error),
      },
    )
  }

  const deleteConsole = (consoleRecord: ConsoleRecord) => {
    const description = consoleRecord.edition
      ? `${consoleRecord.label} (${consoleRecord.edition})`
      : consoleRecord.label
    if (!window.confirm(`Delete ${description}?`)) return
    deleteMutation.reset()
    deleteMutation.mutate(consoleRecord.id, { onSuccess: onClose })
  }

  return {
    form,
    shownConsole,
    isWanted,
    isMarkingOwned,
    isEditing,
    formError: saveMutation.error?.message ?? null,
    deleteError: deleteMutation.error?.message ?? null,
    isDeleting: deleteMutation.isPending,
    isSaving: saveMutation.isPending,
    startEditing,
    startMarkingOwned,
    leaveForm,
    saveConsole,
    deleteConsole,
  }
}

export default useConsoleDrawerContent
