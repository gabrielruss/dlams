import DrawerBody from "@/components/DrawerBody"
import DrawerTitleBar from "@/components/DrawerTitleBar"
import ItemActions from "@/components/ItemActions"
import type { ConsoleRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import ConsoleDetails from "./ConsoleDetails"
import ConsoleForm from "./ConsoleForm"
import useConsoleDrawerContent from "./hooks/useConsoleDrawerContent"

interface ConsoleDrawerContentProps {
  collectionId: number
  openedConsole: ConsoleRecord | undefined
  addedConsoleStatus: ItemStatus
  consoleLabelOptions: string[]
  onClose: () => void
}

function formTitle(
  isEditing: boolean,
  isWanted: boolean,
  isMarkingOwned: boolean,
) {
  if (isMarkingOwned) return "Add console to collection"
  if (isEditing) return "Edit console"
  return isWanted ? "Add console to wishlist" : "Add console"
}

function ConsoleDrawerContent({
  collectionId,
  openedConsole,
  addedConsoleStatus,
  consoleLabelOptions,
  onClose,
}: ConsoleDrawerContentProps) {
  const {
    form,
    shownConsole,
    isWanted,
    isMarkingOwned,
    isEditing,
    formError,
    deleteError,
    isDeleting,
    isSaving,
    startEditing,
    startMarkingOwned,
    leaveForm,
    saveConsole,
    deleteConsole,
  } = useConsoleDrawerContent({
    collectionId,
    openedConsole,
    addedConsoleStatus,
    onClose,
  })
  const viewedConsole = isEditing ? undefined : shownConsole

  return (
    <>
      <DrawerTitleBar
        title={
          viewedConsole?.label ??
          formTitle(shownConsole !== undefined, isWanted, isMarkingOwned)
        }
      />
      {viewedConsole ? (
        <DrawerBody>
          <ItemActions
            typeName="console"
            isDeleting={isDeleting}
            deleteError={deleteError}
            onEdit={startEditing}
            onMarkOwned={isWanted ? startMarkingOwned : undefined}
            onDelete={() => deleteConsole(viewedConsole)}
          />
          <ConsoleDetails consoleRecord={viewedConsole} />
        </DrawerBody>
      ) : (
        <ConsoleForm
          form={form}
          isWanted={isWanted}
          consoleLabelOptions={consoleLabelOptions}
          isSaving={isSaving}
          formError={formError}
          onSave={saveConsole}
          onCancel={leaveForm}
        />
      )}
    </>
  )
}

export default ConsoleDrawerContent
