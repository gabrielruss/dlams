import type { ItemStatus } from "@/types/items"

export const videoGameConditions = [
  "Loose",
  "CIB",
  "New",
  "Item & Box",
] as const

export type VideoGameCondition = (typeof videoGameConditions)[number]

export interface ConsoleRecord {
  id: number
  status: ItemStatus
  console_label_id: number
  label: string
  edition: string | null
  condition: VideoGameCondition | null
}

export interface ConsoleLabel {
  id: number
  name: string
}

export interface ConsoleCreate {
  status: ItemStatus
  label: string
  edition: string | null
  condition: VideoGameCondition | null
}

export interface GameRecord {
  id: number
  status: ItemStatus
  name: string
  condition: VideoGameCondition | null
  console_label_id: number
  console_label: string
  last_played: string | null
  completed: boolean
}

export interface GameCreate {
  status: ItemStatus
  name: string
  condition: VideoGameCondition | null
  console_label: string
  last_played: string | null
  completed: boolean
}
