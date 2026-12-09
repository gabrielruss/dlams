import { useRef } from "react"

import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { GameRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import GameDrawerContent from "./GameDrawerContent"

interface GameDrawerProps {
  collectionId: number
  isOpen: boolean
  openedGame: GameRecord | undefined
  addedGameStatus: ItemStatus
  consoleLabelOptions: string[]
  onClose: () => void
}

function GameDrawer({
  collectionId,
  isOpen,
  openedGame,
  addedGameStatus,
  consoleLabelOptions,
  onClose,
}: GameDrawerProps) {
  const gameNameInputRef = useRef<HTMLInputElement>(null)

  return (
    <Drawer
      open={isOpen}
      swipeDirection="right"
      onOpenChange={(open: boolean) => {
        if (!open) onClose()
      }}
    >
      <DrawerContent initialFocus={gameNameInputRef}>
        <GameDrawerContent
          collectionId={collectionId}
          openedGame={openedGame}
          addedGameStatus={addedGameStatus}
          consoleLabelOptions={consoleLabelOptions}
          nameInputRef={gameNameInputRef}
          onClose={onClose}
        />
      </DrawerContent>
    </Drawer>
  )
}

export default GameDrawer
