import type { ReactNode } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { BookRecord } from "@/features/books/types"
import useListSearch from "@/hooks/useListSearch"
import BookList from "./BookList"
import { bookSearchable } from "./bookSearchable"

interface BookSharedItemsProps {
  books: BookRecord[]
  query: string
  renderSearch: (shownCount: number, totalCount: number) => ReactNode
}

function BookSharedItems({ books, query, renderSearch }: BookSharedItemsProps) {
  const shownBooks = useListSearch(books, bookSearchable, query)
  const searching = query.trim() !== ""

  return (
    <>
      {renderSearch(shownBooks.length, books.length)}
      <Card>
        <CardHeader>
          <CardTitle role="heading" aria-level={2} className="text-xl">
            Books
          </CardTitle>
        </CardHeader>
        <CardContent>
          <BookList
            books={shownBooks}
            emptyMessage={searching ? "No books match." : undefined}
          />
        </CardContent>
      </Card>
    </>
  )
}

export default BookSharedItems
