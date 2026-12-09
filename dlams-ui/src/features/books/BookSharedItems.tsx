import type { ReactNode } from "react"

import SharedListCard from "@/components/SharedListCard"
import type { BookRecord } from "@/features/books/types"
import useListSearch from "@/hooks/useListSearch"
import { itemsWithStatus } from "@/lib/itemStatus"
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
  const hasWantedBooks = itemsWithStatus(books, "wanted").length > 0

  return (
    <>
      {renderSearch(shownBooks.length, books.length)}
      {hasWantedBooks && (
        <SharedListCard title="Wanted books">
          <BookList
            books={itemsWithStatus(shownBooks, "wanted")}
            emptyMessage={searching ? "No books match." : undefined}
          />
        </SharedListCard>
      )}
      <SharedListCard title="Books">
        <BookList
          books={itemsWithStatus(shownBooks, "owned")}
          emptyMessage={searching ? "No books match." : undefined}
        />
      </SharedListCard>
    </>
  )
}

export default BookSharedItems
