import useItemDrawer from "@/hooks/useItemDrawer"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { ConsoleRecord } from "@/features/video-games/types"
import type { ItemStatus } from "@/types/items"
import ConsoleDrawer from "./ConsoleDrawer"
import ConsoleList from "./ConsoleList"
import useConsoleLabels from "./hooks/useConsoleLabels"

interface ConsoleManagerProps {
  collectionId: number
  consoles: ConsoleRecord[]
  status: ItemStatus
  canWrite: boolean
}

const consoleCardText = {
  owned: {
    title: "Consoles",
    addButton: "Add console",
    emptyMessage: undefined,
  },
  wanted: {
    title: "Wanted consoles",
    addButton: "Add wanted console",
    emptyMessage: "No wanted consoles yet.",
  },
}

function ConsoleManager({
  collectionId,
  consoles,
  status,
  canWrite,
}: ConsoleManagerProps) {
  const {
    openedItem: openedConsole,
    isDrawerOpen,
    open: openConsole,
    startAdding,
    close,
  } = useItemDrawer({ type: "console", items: consoles })
  const { consoleLabels } = useConsoleLabels(canWrite)
  const { title, addButton, emptyMessage } = consoleCardText[status]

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
        <ConsoleDrawer
          collectionId={collectionId}
          isOpen={isDrawerOpen}
          openedConsole={openedConsole}
          addedConsoleStatus={status}
          consoleLabelOptions={consoleLabels}
          onClose={close}
        />
      )}

      <CardContent>
        <ConsoleList
          consoles={consoles}
          emptyMessage={emptyMessage}
          onSelect={canWrite ? openConsole : undefined}
        />
      </CardContent>
    </Card>
  )
}

export default ConsoleManager
