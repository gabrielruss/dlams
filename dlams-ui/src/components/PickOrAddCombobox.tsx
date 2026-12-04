import { useState } from "react"

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"

interface PickOrAddComboboxProps {
  id: string
  options: string[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  emptyMessage: string
  maxLength: number
  invalid?: boolean
}

function PickOrAddCombobox({
  id,
  options,
  value,
  onChange,
  placeholder,
  emptyMessage,
  maxLength,
  invalid,
}: PickOrAddComboboxProps) {
  const [query, setQuery] = useState(value)
  const typed = query.trim()
  const hasExactMatch = options.some(
    (option) => option.toLowerCase() === typed.toLowerCase(),
  )
  const items = typed && !hasExactMatch ? [...options, typed] : options

  return (
    <Combobox
      items={items}
      value={value || null}
      onValueChange={(next: string | null) => onChange(next ?? "")}
      inputValue={query}
      onInputValueChange={setQuery}
      autoHighlight
    >
      <ComboboxInput
        id={id}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={invalid}
      />
      <ComboboxContent>
        <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
        <ComboboxList>
          {(item: string) => (
            <ComboboxItem key={item} value={item}>
              {options.includes(item) ? item : `Add "${item}"`}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

export default PickOrAddCombobox
