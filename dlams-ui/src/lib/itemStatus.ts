import type { ItemStatus } from "@/types/items"

export function itemsWithStatus<Item extends { status: ItemStatus }>(
  items: Item[],
  status: ItemStatus,
) {
  return items.filter((item) => item.status === status)
}
