import ListRow from "@/components/ListRow"
import type { BookRecord } from "@/features/books/types"
import { isoDateToMonthDayYear } from "@/lib/dates"

interface BookListProps {
  books: BookRecord[]
  emptyMessage?: string
  onSelect?: (book: BookRecord) => void
}

function BookList({ books, emptyMessage, onSelect }: BookListProps) {
  if (books.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        {emptyMessage ?? "No books in this collection yet."}
      </p>
    )
  }

  return (
    <ul className="divide-y">
      {books.map((book) => (
        <li key={book.id}>
          <ListRow
            title={book.title}
            onSelect={onSelect ? () => onSelect(book) : undefined}
          >
            {book.author}
            {book.edition ? ` · ${book.edition}` : ""} · {book.format}
            {book.finished_reading
              ? ` · Finished ${isoDateToMonthDayYear(book.finished_reading)}`
              : ""}
          </ListRow>
        </li>
      ))}
    </ul>
  )
}

export default BookList
