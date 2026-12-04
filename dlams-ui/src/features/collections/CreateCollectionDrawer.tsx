import { type ReactNode, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"

import DrawerBody from "@/components/DrawerBody"
import DrawerTitleBar from "@/components/DrawerTitleBar"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  createCollectionSchema,
  type CreateCollectionFormValues,
} from "@/features/collections/schemas"
import { setFieldErrorsFromApi } from "@/lib/formErrors"
import {
  type CollectionType,
  collectionTypeNames,
  collectionTypes,
  defaultCollectionType,
} from "@/types/collections"
import useCollections from "./hooks/useCollections"

const collectionTypeItems = collectionTypes.map((type) => ({
  label: collectionTypeNames[type],
  value: type,
}))

interface CreateCollectionDrawerProps {
  renderTrigger: (open: () => void) => ReactNode
}

function CreateCollectionDrawer({
  renderTrigger,
}: CreateCollectionDrawerProps) {
  const { createMutation } = useCollections()
  const [isOpen, setIsOpen] = useState(false)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const form = useForm<CreateCollectionFormValues>({
    resolver: zodResolver(createCollectionSchema),
    defaultValues: { name: "", type: defaultCollectionType },
  })

  const open = () => {
    createMutation.reset()
    setIsOpen(true)
  }

  const close = () => {
    setIsOpen(false)
    form.reset()
    createMutation.reset()
  }

  const createCollection = (values: CreateCollectionFormValues) => {
    createMutation.mutate(values, {
      onSuccess: () => {
        form.reset()
        setIsOpen(false)
      },
      onError: (error) => setFieldErrorsFromApi(form, error),
    })
  }

  return (
    <>
      {renderTrigger(open)}
      <Drawer
        open={isOpen}
        swipeDirection="right"
        onOpenChange={(nextOpen: boolean) => {
          if (!nextOpen) close()
        }}
      >
        <DrawerContent initialFocus={nameInputRef}>
          <DrawerTitleBar title="Create collection" />
          <DrawerBody>
            <form
              onSubmit={form.handleSubmit(createCollection)}
              className="flex flex-col gap-4"
            >
              <Controller
                control={form.control}
                name="name"
                render={({ field: { ref, ...field }, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-collection-name">
                      Collection name
                    </FieldLabel>
                    <Input
                      autoComplete="off"
                      {...field}
                      ref={(element) => {
                        ref(element)
                        nameInputRef.current = element
                      }}
                      id="create-collection-name"
                      aria-invalid={fieldState.invalid}
                    />
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="type"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-collection-type">
                      Type
                    </FieldLabel>
                    <Select
                      items={collectionTypeItems}
                      name={field.name}
                      value={field.value}
                      onValueChange={(type: CollectionType | null) => {
                        if (type) field.onChange(type)
                      }}
                    >
                      <SelectTrigger
                        id="create-collection-type"
                        className="w-full text-base md:text-sm"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent alignItemWithTrigger={false}>
                        {collectionTypeItems.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {fieldState.invalid && (
                      <FieldError errors={[fieldState.error]} />
                    )}
                  </Field>
                )}
              />
              {createMutation.error && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {createMutation.error.message}
                  </AlertDescription>
                </Alert>
              )}
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create collection"}
              </Button>
            </form>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  )
}

export default CreateCollectionDrawer
