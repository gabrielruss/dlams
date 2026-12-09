import useItemDrawer from "@/hooks/useItemDrawer"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { GameRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import GameDrawer from "./GameDrawer"
import GameList from "./GameList"
import useConsoleLabels from "./hooks/useConsoleLabels"

interface GameManagerProps {
  collectionId: number
  games: GameRecord[]
  status: ItemStatus
  canWrite: boolean
}

const gameCardText = {
  owned: { title: "Games", addButton: "Add game", emptyMessage: undefined },
  wanted: {
    title: "Wanted games",
    addButton: "Add wanted game",
    emptyMessage: "No wanted games yet.",
  },
}

function GameManager({
  collectionId,
  games,
  status,
  canWrite,
}: GameManagerProps) {
  const {
    openedItem: openedGame,
    isDrawerOpen,
    open: openGame,
    startAdding,
    close,
  } = useItemDrawer({ type: "game", items: games })
  const { consoleLabels } = useConsoleLabels(canWrite)
  const { title, addButton, emptyMessage } = gameCardText[status]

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
        <GameDrawer
          collectionId={collectionId}
          isOpen={isDrawerOpen}
          openedGame={openedGame}
          addedGameStatus={status}
          consoleLabelOptions={consoleLabels}
          onClose={close}
        />
      )}
      <CardContent>
        <GameList
          games={games}
          emptyMessage={emptyMessage}
          onSelect={canWrite ? openGame : undefined}
        />
      </CardContent>
    </Card>
  )
}

export default GameManager
