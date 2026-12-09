import { Controller, type UseFormReturn } from "react-hook-form"

import DrawerBody from "@/components/DrawerBody"
import DrawerFooterBar from "@/components/DrawerFooterBar"
import OptionSelect from "@/components/OptionSelect"
import PickOrAddCombobox from "@/components/PickOrAddCombobox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { ConsoleFormValues } from "@/features/video-games/schemas"
import { videoGameConditions } from "@/features/video-games/types"

interface ConsoleFormProps {
  form: UseFormReturn<ConsoleFormValues>
  isWanted: boolean
  consoleLabelOptions: string[]
  isSaving: boolean
  formError: string | null
  onSave: (values: ConsoleFormValues) => void
  onCancel: () => void
}

function ConsoleForm({
  form,
  isWanted,
  consoleLabelOptions,
  isSaving,
  formError,
  onSave,
  onCancel,
}: ConsoleFormProps) {
  return (
    <form
      onSubmit={form.handleSubmit(onSave)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <DrawerBody>
        <Controller
          control={form.control}
          name="label"
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="console-label">Console label</FieldLabel>
              <PickOrAddCombobox
                id="console-label"
                options={consoleLabelOptions}
                value={field.value}
                onChange={field.onChange}
                placeholder="Select or add a console"
                emptyMessage="Type to add a console"
                maxLength={100}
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
              <FieldLabel htmlFor="console-edition">
                Edition / details
              </FieldLabel>
              <Input
                autoComplete="off"
                placeholder="Optional"
                {...field}
                id="console-edition"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
            </Field>
          )}
        />
        {!isWanted && (
          <Controller
            control={form.control}
            name="condition"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="console-condition">Condition</FieldLabel>
                <OptionSelect
                  id="console-condition"
                  name={field.name}
                  options={videoGameConditions}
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
          {isSaving ? "Saving..." : "Save console"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </DrawerFooterBar>
    </form>
  )
}

export default ConsoleForm
