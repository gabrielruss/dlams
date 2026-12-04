import CollectionNotices from "@/components/CollectionNotices"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { Collection } from "@/types/collections"
import { canWriteCollection } from "@/lib/permissions"
import ConsoleManager from "./ConsoleManager"
import GameManager from "./GameManager"
import useVideoGamesCollection from "./hooks/useVideoGamesCollection"

interface VideoGamesWorkspaceProps {
  collection: Collection
}

function VideoGamesWorkspace({ collection }: VideoGamesWorkspaceProps) {
  const { consoles, games, isPending, error } = useVideoGamesCollection(
    collection.id,
  )
  const canWrite = canWriteCollection(collection.access)

  if (isPending) return <p>Loading collection items...</p>

  return (
    <div className="flex flex-col gap-6">
      <CollectionNotices collection={collection} />
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ConsoleManager
          collectionId={collection.id}
          consoles={consoles}
          canWrite={canWrite}
        />
        <GameManager
          collectionId={collection.id}
          games={games}
          canWrite={canWrite}
        />
      </div>
    </div>
  )
}

export default VideoGamesWorkspace
