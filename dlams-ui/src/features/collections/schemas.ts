import * as z from "zod"

import { collectionTypes } from "@/types/collections"

export const collectionNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Collection name is required")
    .max(100, "Collection names can be at most 100 characters"),
})

export type CollectionNameFormValues = z.infer<typeof collectionNameSchema>

export const createCollectionSchema = collectionNameSchema.extend({
  type: z.enum(collectionTypes),
})

export type CreateCollectionFormValues = z.infer<typeof createCollectionSchema>

export const linkNameSchema = z.object({
  name: z.string().trim().max(50, "Link names can be at most 50 characters"),
})

export type LinkNameFormValues = z.infer<typeof linkNameSchema>
