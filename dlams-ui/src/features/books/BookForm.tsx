import type { RefObject } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import DrawerBody from "@/components/DrawerBody"
import DrawerFooterBar from "@/components/DrawerFooterBar"
import OptionSelect from "@/components/OptionSelect"
import PastDatePicker from "@/components/PastDatePicker"
import PickOrAddCombobox from "@/components/PickOrAddCombobox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { bookFormOptions, type BookFormValues } from "@/features/books/schemas"
import { bookFormats } from "@/features/books/types"

interface BookFormProps {
  form: UseFormReturn<BookFormValues>
  isWanted: boolean
  authorOptions: string[]
  isSaving: boolean
  focusTitleOnMount: boolean
  titleInputRef: RefObject<HTMLInputElement | null>
  formError: string | null
  onSave: (values: BookFormValues) => void
  onCancel: () => void
}

function BookForm({
  form,
  isWanted,
  authorOptions,
  isSaving,
  focusTitleOnMount,
  titleInputRef,
  formError,
  onSave,
  onCancel,
}: BookFormProps) {
  return (
    <form
      onSubmit={form.handleSubmit(onSave)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <DrawerBody>
        <Controller
          control={form.control}
          name="title"
          render={({ field: { ref, ...field }, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="book-title">Title</FieldLabel>
              <Input
                autoComplete="off"
                autoFocus={focusTitleOnMount}
                {...field}
                ref={(element) => {
                  ref(element)
                  titleInputRef.current = element
                }}
                id="book-title"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="author"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="book-author">Author</FieldLabel>
              <PickOrAddCombobox
                id="book-author"
                options={authorOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder="Select or add an author"
                emptyMessage="Type to add an author"
                maxLength={200}
                invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="edition"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="book-edition">Edition</FieldLabel>
              <Input
                autoComplete="off"
                {...field}
                id="book-edition"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="format"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="book-format">Format</FieldLabel>
              <OptionSelect
                id="book-format"
                name={field.name}
                options={isWanted ? bookFormOptions : bookFormats}
                value={field.value}
                onChange={field.onChange}
                invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {!isWanted && (
          <Controller
            control={form.control}
            name="finishedReading"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel id="book-finished-reading-label">
                  Finished reading
                </FieldLabel>
                <PastDatePicker
                  id="book-finished-reading"
                  labelId="book-finished-reading-label"
                  value={field.value}
                  onChange={field.onChange}
                  invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />
        )}
        {formError && (
          <Alert variant="destructive">
            <AlertDescription>{formError}</AlertDescription>
          </Alert>
        )}
      </DrawerBody>
      <DrawerFooterBar>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Saving..." : "Save book"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </DrawerFooterBar>
    </form>
  )
}

export default BookForm
