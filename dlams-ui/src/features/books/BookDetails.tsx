import ItemDetailRows from "@/components/ItemDetailRows"
import type { BookRecord } from "@/features/books/types"
import { isoDateToMonthDayYear } from "@/lib/dates"

interface BookDetailsProps {
  book: BookRecord
}

function BookDetails({ book }: BookDetailsProps) {
  const wantedRows = [
    { label: "Author", value: book.author },
    { label: "Edition", value: book.edition },
    { label: "Format", value: book.format },
  ]
  if (book.status === "wanted") return <ItemDetailRows rows={wantedRows} />

  return (
    <ItemDetailRows
      rows={[
        ...wantedRows,
        {
          label: "Finished reading",
          value: book.finished_reading
            ? isoDateToMonthDayYear(book.finished_reading)
            : null,
        },
      ]}
    />
  )
}

export default BookDetails
