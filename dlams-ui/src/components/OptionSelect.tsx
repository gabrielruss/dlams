import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface OptionSelectProps<Option extends string> {
  id: string
  name: string
  options: readonly Option[]
  value: Option
  onChange: (option: Option) => void
  invalid?: boolean
}

function OptionSelect<Option extends string>({
  id,
  name,
  options,
  value,
  onChange,
  invalid,
}: OptionSelectProps<Option>) {
  const items = options.map((option) => ({ label: option, value: option }))

  return (
    <Select
      items={items}
      name={name}
      value={value}
      onValueChange={(next: Option | null) => {
        if (next) onChange(next)
      }}
    >
      <SelectTrigger
        id={id}
        className="w-full text-base md:text-sm"
        aria-invalid={invalid}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export default OptionSelect
