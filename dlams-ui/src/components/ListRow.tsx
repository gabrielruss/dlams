import type { ReactNode } from "react"
import { ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"

interface ListRowProps {
  title: string
  badge?: ReactNode
  children: ReactNode
  onSelect?: () => void
}

function ListRow({ title, badge, children, onSelect }: ListRowProps) {
  const text = (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <p className="font-medium">{title}</p>
        {badge}
      </div>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  )

  if (!onSelect) return <div className="py-3">{text}</div>

  return (
    <Button
      className="-mx-2 h-auto w-[calc(100%+1rem)] justify-between gap-3 px-2 py-3 text-left text-base font-normal whitespace-normal"
      type="button"
      variant="ghost"
      onClick={onSelect}
    >
      <span className="sr-only">View </span>
      {text}
      <ChevronRight aria-hidden="true" className="text-muted-foreground" />
    </Button>
  )
}

export default ListRow
