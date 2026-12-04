import type { CountNames } from "@/types/items"

export function countText(count: number, names: CountNames) {
  return `${count} ${count === 1 ? names.one : names.many}`
}
