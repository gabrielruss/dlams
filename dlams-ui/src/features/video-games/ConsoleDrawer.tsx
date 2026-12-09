import { Drawer, DrawerContent } from "@/components/ui/drawer"
import type { ConsoleRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import ConsoleDrawerContent from "./ConsoleDrawerContent"

interface ConsoleDrawerProps {
  collectionId: number
  isOpen: boolean
  openedConsole: ConsoleRecord | undefined
  addedConsoleStatus: ItemStatus
  consoleLabelOptions: string[]
  onClose: () => void
}

function ConsoleDrawer({
  collectionId,
  isOpen,
  openedConsole,
  addedConsoleStatus,
  consoleLabelOptions,
  onClose,
}: ConsoleDrawerProps) {
  return (
    <Drawer
      open={isOpen}
      swipeDirection="right"
      onOpenChange={(open: boolean) => {
        if (!open) onClose()
      }}
    >
      <DrawerContent>
        <ConsoleDrawerContent
          collectionId={collectionId}
          openedConsole={openedConsole}
          addedConsoleStatus={addedConsoleStatus}
          consoleLabelOptions={consoleLabelOptions}
          onClose={onClose}
        />
      </DrawerContent>
    </Drawer>
  )
}

export default ConsoleDrawer
