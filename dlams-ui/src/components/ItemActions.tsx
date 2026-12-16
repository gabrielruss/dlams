import { Check, Pencil, Trash2 } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

interface ItemActionsProps {
  typeName: string
  isDeleting: boolean
  deleteError: string | null
  onEdit: () => void
  onDelete: () => void
  onMarkOwned?: () => void
}

function ItemActions({
  typeName,
  isDeleting,
  deleteError,
  onEdit,
  onDelete,
  onMarkOwned,
}: ItemActionsProps) {
  return (
    <div className="flex flex-col items-end gap-2">
      {onMarkOwned && (
        <Button type="button" className="w-full" onClick={onMarkOwned}>
          <Check data-icon="inline-start" aria-hidden="true" />
          Got it
        </Button>
      )}
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onEdit}>
          <Pencil data-icon="inline-start" aria-hidden="true" />
          Edit
        </Button>
        <Button
          type="button"
          variant="destructive"
          aria-label={`Delete ${typeName}`}
          disabled={isDeleting}
          onClick={onDelete}
        >
          <Trash2 data-icon="inline-start" aria-hidden="true" />
          Delete
        </Button>
      </div>
      {deleteError && (
        <Alert variant="destructive">
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}
    </div>
  )
}

export default ItemActions
