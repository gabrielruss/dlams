import * as z from "zod"

import { bookFormats } from "@/features/books/types"
import { isAfterToday } from "@/lib/dates"

export const anyBookFormat = "Any format"
export const bookFormOptions = [anyBookFormat, ...bookFormats] as const

export const bookFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(200, "Title must be 200 characters or fewer"),
  author: z
    .string()
    .trim()
    .min(1, "Author is required")
    .max(200, "Author must be 200 characters or fewer"),
  edition: z
    .string()
    .trim()
    .max(100, "Edition must be 100 characters or fewer"),
  format: z.enum(bookFormOptions),
  finishedReading: z
    .string()
    .refine(
      (value) => !value || !isAfterToday(value),
      "Finished reading can't be in the future",
    ),
})

export type BookFormValues = z.infer<typeof bookFormSchema>
