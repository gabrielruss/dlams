import PageHeading from "@/components/PageHeading"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { canWriteCollection } from "@/lib/permissions"
import type { Collection } from "@/types/collections"
import { resolveCollectionWorkspace } from "./collectionWorkspaceResolver"
import CreateCollectionDrawer from "./CreateCollectionDrawer"
import EditCollectionDrawer from "./EditCollectionDrawer"
import ShareCollectionDrawer from "./ShareCollectionDrawer"
import useCollections from "./hooks/useCollections"

interface CollectionBodyProps {
  isPending: boolean
  collection: Collection | undefined
}

function CollectionBody({ isPending, collection }: CollectionBodyProps) {
  if (isPending) return <p>Loading collections...</p>
  if (!collection) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p>Create a collection to start tracking consoles, games, or books.</p>
        <CreateCollectionDrawer
          renderTrigger={(open) => (
            <Button type="button" onClick={open}>
              Create collection
            </Button>
          )}
        />
      </div>
    )
  }

  const SelectedWorkspace = resolveCollectionWorkspace(collection.type)
  if (!SelectedWorkspace) {
    return (
      <p role="status">
        This collection type is not supported in the current UI yet.
      </p>
    )
  }

  return <SelectedWorkspace collection={collection} />
}

function CollectionWorkspace() {
  const { selectedCollection, isPending, error } = useCollections()
  const collection = selectedCollection
  const canWrite =
    collection !== undefined && canWriteCollection(collection.access)

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading>{collection?.name ?? "Your collections"}</PageHeading>
        {canWrite && (
          <div className="flex items-start gap-2">
            <EditCollectionDrawer collection={collection} />
            <ShareCollectionDrawer collection={collection} />
          </div>
        )}
      </header>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}
      <CollectionBody isPending={isPending} collection={collection} />
    </section>
  )
}

export default CollectionWorkspace
