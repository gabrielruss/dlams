import type { RefObject } from "react"

import DrawerBody from "@/components/DrawerBody"
import DrawerTitleBar from "@/components/DrawerTitleBar"
import ItemActions from "@/components/ItemActions"
import type { GameRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import GameDetails from "./GameDetails"
import GameForm from "./GameForm"
import useGameDrawerContent from "./hooks/useGameDrawerContent"

interface GameDrawerContentProps {
  collectionId: number
  openedGame: GameRecord | undefined
  addedGameStatus: ItemStatus
  consoleLabelOptions: string[]
  nameInputRef: RefObject<HTMLInputElement | null>
  onClose: () => void
}

function formTitle(isEditing: boolean, isWanted: boolean) {
  if (isEditing) return "Edit game"
  return isWanted ? "Add game to wishlist" : "Add game"
}

function GameDrawerContent({
  collectionId,
  openedGame,
  addedGameStatus,
  consoleLabelOptions,
  nameInputRef,
  onClose,
}: GameDrawerContentProps) {
  const {
    form,
    shownGame,
    isWanted,
    isEditing,
    formError,
    deleteError,
    isDeleting,
    isSaving,
    startEditing,
    leaveForm,
    saveGame,
    deleteGame,
  } = useGameDrawerContent({
    collectionId,
    openedGame,
    addedGameStatus,
    onClose,
  })
  const viewedGame = isEditing ? undefined : shownGame

  return (
    <>
      <DrawerTitleBar
        title={viewedGame?.name ?? formTitle(shownGame !== undefined, isWanted)}
      />
      {viewedGame ? (
        <DrawerBody>
          <ItemActions
            typeName="game"
            isDeleting={isDeleting}
            deleteError={deleteError}
            onEdit={startEditing}
            onDelete={() => deleteGame(viewedGame)}
          />
          <GameDetails game={viewedGame} />
        </DrawerBody>
      ) : (
        <GameForm
          form={form}
          isWanted={isWanted}
          consoleLabelOptions={consoleLabelOptions}
          isSaving={isSaving}
          focusNameOnMount={shownGame !== undefined}
          nameInputRef={nameInputRef}
          formError={formError}
          onSave={saveGame}
          onCancel={leaveForm}
        />
      )}
    </>
  )
}

export default GameDrawerContent
