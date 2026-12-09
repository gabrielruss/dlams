import type { ReactNode } from "react"

import SharedListCard from "@/components/SharedListCard"
import type { ConsoleRecord, GameRecord } from "@/features/video-games/types"
import useListSearch from "@/hooks/useListSearch"
import { itemsWithStatus } from "@/lib/itemStatus"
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
  const hasWantedItems =
    itemsWithStatus(consoles, "wanted").length > 0 ||
    itemsWithStatus(games, "wanted").length > 0

  return (
    <>
      {renderSearch(
        shownConsoles.length + shownGames.length,
        consoles.length + games.length,
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {hasWantedItems && (
          <>
            <SharedListCard title="Wanted consoles">
              <ConsoleList
                consoles={itemsWithStatus(shownConsoles, "wanted")}
                emptyMessage={
                  searching ? "No consoles match." : "No wanted consoles."
                }
              />
            </SharedListCard>
            <SharedListCard title="Wanted games">
              <GameList
                games={itemsWithStatus(shownGames, "wanted")}
                emptyMessage={
                  searching ? "No games match." : "No wanted games."
                }
              />
            </SharedListCard>
          </>
        )}
        <SharedListCard title="Consoles">
          <ConsoleList
            consoles={itemsWithStatus(shownConsoles, "owned")}
            emptyMessage={searching ? "No consoles match." : undefined}
          />
        </SharedListCard>
        <SharedListCard title="Games">
          <GameList
            games={itemsWithStatus(shownGames, "owned")}
            emptyMessage={searching ? "No games match." : undefined}
          />
        </SharedListCard>
      </div>
    </>
  )
}

export default VideoGameSharedItems
