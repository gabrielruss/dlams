import type { ReactNode } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ConsoleRecord, GameRecord } from "@/features/video-games/types"
import useListSearch from "@/hooks/useListSearch"
import ConsoleList from "./ConsoleList"
import GameList from "./GameList"
import { consoleSearchable, gameSearchable } from "./videoGameOptions"

interface VideoGameSharedItemsProps {
  consoles: ConsoleRecord[]
  games: GameRecord[]
  query: string
  renderSearch: (shownCount: number, totalCount: number) => ReactNode
}

function VideoGameSharedItems({
  consoles,
  games,
  query,
  renderSearch,
}: VideoGameSharedItemsProps) {
  const shownConsoles = useListSearch(consoles, consoleSearchable, query)
  const shownGames = useListSearch(games, gameSearchable, query)
  const searching = query.trim() !== ""

  return (
    <>
      {renderSearch(
        shownConsoles.length + shownGames.length,
        consoles.length + games.length,
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="text-xl">
              Consoles
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ConsoleList
              consoles={shownConsoles}
              emptyMessage={searching ? "No consoles match." : undefined}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle role="heading" aria-level={2} className="text-xl">
              Games
            </CardTitle>
          </CardHeader>
          <CardContent>
            <GameList
              games={shownGames}
              emptyMessage={searching ? "No games match." : undefined}
            />
          </CardContent>
        </Card>
      </div>
    </>
  )
}

export default VideoGameSharedItems
