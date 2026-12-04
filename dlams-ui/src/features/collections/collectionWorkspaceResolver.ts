import type { ComponentType } from "react"

import type { Collection, CollectionType } from "@/types/collections"
import BooksWorkspace from "@/features/books/BooksWorkspace"
import VideoGamesWorkspace from "@/features/video-games/VideoGamesWorkspace"
import { collectionTypes } from "@/types/collections"

interface CollectionWorkspaceProps {
  collection: Collection
}

type CollectionWorkspaceComponent = ComponentType<CollectionWorkspaceProps>

const collectionWorkspaces: Record<
  CollectionType,
  CollectionWorkspaceComponent
> = {
  video_game: VideoGamesWorkspace,
  book: BooksWorkspace,
}

function isCollectionType(type: string): type is CollectionType {
  return collectionTypes.some((collectionType) => collectionType === type)
}

export function resolveCollectionWorkspace(
  selectedCollectionType: string,
): CollectionWorkspaceComponent | undefined {
  if (!isCollectionType(selectedCollectionType)) return undefined
  return collectionWorkspaces[selectedCollectionType]
}
