import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"

import { gamesApi } from "@/features/video-games/api/games"
import {
  gameFormSchema,
  type GameFormValues,
} from "@/features/video-games/schemas"
import type { GameCreate, GameRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import { setFieldErrorsFromApi } from "@/lib/formErrors"
import { invalidateVideoGameCollection } from "../invalidateVideoGameCollection"

interface UseGameDrawerContentOptions {
  collectionId: number
  openedGame: GameRecord | undefined
  addedGameStatus: ItemStatus
  onClose: () => void
}

const emptyGameFormValues: GameFormValues = {
  name: "",
  condition: "Loose",
  consoleLabel: "",
  lastPlayed: "",
  completed: false,
}

const wantedGameFields = {
  condition: null,
  last_played: null,
  completed: false,
}

const gameFormValues = (game: GameRecord): GameFormValues => ({
  name: game.name,
  condition: game.condition ?? emptyGameFormValues.condition,
  consoleLabel: game.console_label,
  lastPlayed: game.last_played ?? "",
  completed: game.completed,
})

function useGameDrawerContent({
  collectionId,
  openedGame,
  addedGameStatus,
  onClose,
}: UseGameDrawerContentOptions) {
  const queryClient = useQueryClient()
  const [shownGame, setShownGame] = useState(openedGame)
  if (openedGame && openedGame !== shownGame) setShownGame(openedGame)

  const [isMarkingOwned, setIsMarkingOwned] = useState(false)
  const status = isMarkingOwned
    ? "owned"
    : (shownGame?.status ?? addedGameStatus)
  const isWanted = status === "wanted"
  const [isEditing, setIsEditing] = useState(false)
  const form = useForm<GameFormValues>({
    resolver: zodResolver(gameFormSchema),
    defaultValues: emptyGameFormValues,
  })

  const saveMutation = useMutation({
    mutationFn: ({ id, data }: { id: number | null; data: GameCreate }) =>
      id === null
        ? gamesApi.create(collectionId, data)
        : gamesApi.update(collectionId, id, data),
    onSuccess: () => {
      onClose()
      return invalidateVideoGameCollection(queryClient, collectionId)
    },
  })
  const deleteMutation = useMutation({
    mutationFn: (gameId: number) => gamesApi.delete(collectionId, gameId),
    onSuccess: () => invalidateVideoGameCollection(queryClient, collectionId),
  })

  const clearErrors = () => {
    saveMutation.reset()
    deleteMutation.reset()
  }

  const startEditing = () => {
    if (shownGame === undefined) return
    form.reset(gameFormValues(shownGame))
    clearErrors()
    setIsEditing(true)
  }

  const leaveForm = () => {
    if (shownGame === undefined) {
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

  const saveGame = (values: GameFormValues) => {
    const data: GameCreate = {
      status,
      name: values.name,
      console_label: values.consoleLabel,
      ...(isWanted
        ? wantedGameFields
        : {
            condition: values.condition,
            last_played: values.lastPlayed || null,
            completed: values.completed,
          }),
    }
    saveMutation.mutate(
      { id: shownGame?.id ?? null, data },
      {
        onError: (error) =>
          setFieldErrorsFromApi(form, error, {
            console_label: "consoleLabel",
            last_played: "lastPlayed",
          }),
      },
    )
  }

  const deleteGame = (game: GameRecord) => {
    if (!window.confirm(`Delete "${game.name}"? This cannot be undone.`)) return
    deleteMutation.reset()
    deleteMutation.mutate(game.id, { onSuccess: onClose })
  }

  return {
    form,
    shownGame,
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
    saveGame,
    deleteGame,
  }
}

export default useGameDrawerContent
