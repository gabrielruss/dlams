import ItemDetailRows from "@/components/ItemDetailRows"
import type { ConsoleRecord } from "@/features/video-games/types"

interface ConsoleDetailsProps {
  consoleRecord: ConsoleRecord
}

function ConsoleDetails({ consoleRecord }: ConsoleDetailsProps) {
  const editionRow = { label: "Edition", value: consoleRecord.edition }
  if (consoleRecord.status === "wanted") {
    return <ItemDetailRows rows={[editionRow]} />
  }

  return (
    <ItemDetailRows
      rows={[
        editionRow,
        { label: "Condition", value: consoleRecord.condition },
      ]}
    />
  )
}

export default ConsoleDetails
