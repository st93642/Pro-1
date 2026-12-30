import {
  BOOK_ISBN_CAPACITY,
  BOOK_TITLE_CAPACITY,
  Book,
  BookDeleteKey,
  BookFilter,
  BookSortKey,
  CURRENT_YEAR,
  DateRange,
  GENRE_COUNT,
  LibraryData,
  LibraryStatistics,
  MAX_BOOKS,
  MAX_READERS,
  NumberRange,
  PRICE_CENTS_MAX,
  READER_CODE_CAPACITY,
  READER_NAME_CAPACITY,
  READER_SURNAME_CAPACITY,
  Reader,
  ReaderDeleteKey,
  ReaderFilter,
  ReaderSortKey,
  YEAR_AHEAD_MAX,
  YEAR_MIN,
  createEmptyBookFilter,
  createEmptyReaderFilter,
} from "./types";
import {
  compareDate,
  compareFolded,
  compareInt32,
  containsFolded,
  dateRangeContains,
  dateRangeLimited,
  formatPrice,
  isEmptyDate,
  isValidDate,
  isValidIsbn13,
  rangeContains,
  rangeLimited,
  utf8ByteLength,
} from "./textUtils";

const BORROWED_MATCH =
  "Cannot delete the matching books because at least one is borrowed.";

function validateTextField(
  value: string,
  capacity: number,
  fieldName: string
): string | null {
  const bytes = utf8ByteLength(value);
  if (bytes >= capacity) return `The ${fieldName} is too long.`;
  if (bytes === 0) return `The ${fieldName} must not be empty.`;
  return null;
}

export function checkIsbn(isbn: string): string | null {
  if (utf8ByteLength(isbn) >= BOOK_ISBN_CAPACITY) return "The ISBN is too long.";
  if (!isValidIsbn13(isbn)) return "The ISBN must be 13 digits.";
  return null;
}

export function checkBookTitle(title: string): string | null {
  return validateTextField(title, BOOK_TITLE_CAPACITY, "book title");
}

export function validateBookFields(book: Book): string | null {
  const latestYear = Math.max(CURRENT_YEAR, new Date().getFullYear()) + YEAR_AHEAD_MAX;
  const isbnErr = checkIsbn(book.isbn);
  if (isbnErr) return isbnErr;
  const titleErr = checkBookTitle(book.title);
  if (titleErr) return titleErr;
  if (book.year < YEAR_MIN || book.year > latestYear) {
    return `The publication year must be from ${YEAR_MIN} to ${latestYear}.`;
  }
  if (book.priceCents < 0 || book.priceCents > PRICE_CENTS_MAX) {
    return `The price must be from 0.00 to ${formatPrice(PRICE_CENTS_MAX)}.`;
  }
  if (!Number.isInteger(book.genre) || book.genre < 0 || book.genre >= GENRE_COUNT) {
    return "The book genre is invalid.";
  }
  return null;
}

export function libraryBookByIsbn(library: LibraryData, isbn: string): Book | undefined {
  if (isbn.length === 0) return undefined;
  return library.books.find((b) => b.isbn === isbn);
}

export function libraryReaderByCode(library: LibraryData, code: string): Reader | undefined {
  if (code.length === 0) return undefined;
  return library.readers.find((r) => r.code === code);
}

export function bookHolder(library: LibraryData, isbn: string): Reader | undefined {
  if (isbn.length === 0) return undefined;
  return library.readers.find((r) => r.loan.bookIsbn === isbn);
}

export function bookMatches(book: Book, filter: BookFilter): boolean {
  return (
    containsFolded(book.title, filter.title) &&
    rangeContains(filter.years, book.year) &&
    rangeContains(filter.prices, book.priceCents)
  );
}

export function readerMatches(reader: Reader, filter: ReaderFilter): boolean {
  const limited = dateRangeLimited(filter.dates);
  return (
    containsFolded(reader.surname, filter.surname) &&
    containsFolded(reader.name, filter.name) &&
    (!limited || !isEmptyDate(reader.loan.borrowed)) &&
    dateRangeContains(filter.dates, reader.loan.borrowed)
  );
}

export function libraryBookDeleteRefusal(library: LibraryData, isbn: string): string | null {
  if (libraryBookByIsbn(library, isbn) && bookHolder(library, isbn)) {
    return "Cannot delete a book that is currently borrowed.";
  }
  return null;
}

export function libraryShownBookDeleteRefusal(
  library: LibraryData,
  filter: BookFilter
): string | null {
  for (const book of library.books) {
    if (bookMatches(book, filter) && bookHolder(library, book.isbn)) {
      return "Cannot delete the shown books because at least one is borrowed.";
    }
  }
  return null;
}

export function libraryAddBook(
  library: LibraryData,
  book: Book
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const err = validateBookFields(book);
  if (err) return { ok: false, error: err };
  if (libraryBookByIsbn(library, book.isbn)) {
    return { ok: false, error: "That ISBN already exists." };
  }
  if (library.books.length >= MAX_BOOKS) {
    return { ok: false, error: `The book list is full (${MAX_BOOKS} books).` };
  }
  return {
    ok: true,
    library: {
      books: [...library.books, { ...book }],
      readers: library.readers,
    },
  };
}

export function libraryEditBook(
  library: LibraryData,
  book: Book
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const err = validateBookFields(book);
  if (err) return { ok: false, error: err };
  const idx = library.books.findIndex((b) => b.isbn === book.isbn);
  if (idx === -1) return { ok: false, error: "The book was not found." };
  const nextBooks = [...library.books];
  nextBooks[idx] = { ...book };
  return {
    ok: true,
    library: {
      books: nextBooks,
      readers: library.readers,
    },
  };
}

export function libraryDeleteBook(
  library: LibraryData,
  isbn: string
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const idx = library.books.findIndex((b) => b.isbn === isbn);
  if (idx === -1) return { ok: false, error: "The book was not found." };
  const refusal = libraryBookDeleteRefusal(library, isbn);
  if (refusal) return { ok: false, error: refusal };
  return {
    ok: true,
    library: {
      books: library.books.filter((_, i) => i !== idx),
      readers: library.readers,
    },
  };
}

export function libraryDeleteShownBooks(
  library: LibraryData,
  filter: BookFilter
): { ok: true; library: LibraryData; deleted: number } | { ok: false; error: string } {
  const refusal = libraryShownBookDeleteRefusal(library, filter);
  if (refusal) return { ok: false, error: refusal };
  const kept = library.books.filter((b) => !bookMatches(b, filter));
  return {
    ok: true,
    deleted: library.books.length - kept.length,
    library: {
      books: kept,
      readers: library.readers,
    },
  };
}

function buildBookCriterionFilter(
  key: BookDeleteKey,
  text: string,
  range: NumberRange
): BookFilter {
  const filter = createEmptyBookFilter();
  if (key === "title") filter.title = text;
  else if (key === "year") filter.years = range;
  else if (key === "price") filter.prices = range;
  return filter;
}

function bookCriterionError(
  key: BookDeleteKey,
  text: string,
  range: NumberRange
): string | null {
  if (key === "year" || key === "price") {
    if (!rangeLimited(range)) return "Enter at least one bound of the range.";
    return null;
  }
  if (text.length === 0) return "Enter the value that selects the records.";
  return null;
}

export function libraryCountBooksBy(
  library: LibraryData,
  key: BookDeleteKey,
  text: string,
  range: NumberRange
): number {
  if (key === "isbn") {
    return libraryBookByIsbn(library, text) ? 1 : 0;
  }
  const filter = buildBookCriterionFilter(key, text, range);
  let count = 0;
  for (const book of library.books) {
    if (bookMatches(book, filter)) count++;
  }
  return count;
}

export function libraryDeleteBooksBy(
  library: LibraryData,
  key: BookDeleteKey,
  text: string,
  range: NumberRange
): { ok: true; library: LibraryData; deleted: number } | { ok: false; error: string } {
  const err = bookCriterionError(key, text, range);
  if (err) return { ok: false, error: err };

  if (key === "isbn") {
    const res = libraryDeleteBook(library, text);
    if (!res.ok) return res;
    return { ok: true, library: res.library, deleted: 1 };
  }

  const filter = buildBookCriterionFilter(key, text, range);
  const refusal = libraryShownBookDeleteRefusal(library, filter);
  if (refusal) return { ok: false, error: BORROWED_MATCH };

  const kept = library.books.filter((b) => !bookMatches(b, filter));
  return {
    ok: true,
    deleted: library.books.length - kept.length,
    library: {
      books: kept,
      readers: library.readers,
    },
  };
}

export function validateReaderFields(reader: Reader): string | null {
  const codeErr = validateTextField(reader.code, READER_CODE_CAPACITY, "reader code");
  if (codeErr) return codeErr;
  const surnameErr = validateTextField(
    reader.surname,
    READER_SURNAME_CAPACITY,
    "reader surname"
  );
  if (surnameErr) return surnameErr;
  const nameErr = validateTextField(reader.name, READER_NAME_CAPACITY, "reader name");
  if (nameErr) return nameErr;

  if (reader.loan.bookIsbn.length === 0) {
    if (!isEmptyDate(reader.loan.borrowed) || !isEmptyDate(reader.loan.returned)) {
      return "A reader without a borrowed book must not have loan dates.";
    }
    return null;
  }

  if (utf8ByteLength(reader.loan.bookIsbn) >= BOOK_ISBN_CAPACITY) {
    return "The ISBN is too long.";
  }
  if (!isValidIsbn13(reader.loan.bookIsbn)) {
    return "The ISBN must be 13 digits.";
  }
  if (!isValidDate(reader.loan.borrowed)) {
    return "The date borrowed is not a valid date.";
  }
  if (!isValidDate(reader.loan.returned)) {
    return "The return date is not a valid date.";
  }
  if (compareDate(reader.loan.returned, reader.loan.borrowed) < 0) {
    return "The return date must not be before the date borrowed.";
  }
  return null;
}

function validateReaderLoan(
  library: LibraryData,
  reader: Reader,
  selfCode: string | null
): string | null {
  const isbn = reader.loan.bookIsbn;
  if (isbn.length === 0) return null;
  if (!libraryBookByIsbn(library, isbn)) {
    return "The borrowed book does not exist.";
  }
  const holder = bookHolder(library, isbn);
  if (holder && holder.code !== selfCode) {
    return "That book is already borrowed by another reader.";
  }
  return null;
}

export function libraryAddReader(
  library: LibraryData,
  reader: Reader
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const fieldErr = validateReaderFields(reader);
  if (fieldErr) return { ok: false, error: fieldErr };
  if (libraryReaderByCode(library, reader.code)) {
    return { ok: false, error: "That reader code already exists." };
  }
  const loanErr = validateReaderLoan(library, reader, null);
  if (loanErr) return { ok: false, error: loanErr };
  if (library.readers.length >= MAX_READERS) {
    return { ok: false, error: `The reader list is full (${MAX_READERS} readers).` };
  }
  return {
    ok: true,
    library: {
      books: library.books,
      readers: [
        ...library.readers,
        {
          ...reader,
          loan: {
            bookIsbn: reader.loan.bookIsbn,
            borrowed: { ...reader.loan.borrowed },
            returned: { ...reader.loan.returned },
          },
        },
      ],
    },
  };
}

export function libraryEditReader(
  library: LibraryData,
  reader: Reader
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const fieldErr = validateReaderFields(reader);
  if (fieldErr) return { ok: false, error: fieldErr };
  const idx = library.readers.findIndex((r) => r.code === reader.code);
  if (idx === -1) return { ok: false, error: "The reader was not found." };
  const loanErr = validateReaderLoan(library, reader, reader.code);
  if (loanErr) return { ok: false, error: loanErr };

  const nextReaders = [...library.readers];
  nextReaders[idx] = {
    ...reader,
    loan: {
      bookIsbn: reader.loan.bookIsbn,
      borrowed: { ...reader.loan.borrowed },
      returned: { ...reader.loan.returned },
    },
  };
  return {
    ok: true,
    library: {
      books: library.books,
      readers: nextReaders,
    },
  };
}

export function libraryDeleteReader(
  library: LibraryData,
  code: string
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const idx = library.readers.findIndex((r) => r.code === code);
  if (idx === -1) return { ok: false, error: "The reader was not found." };
  return {
    ok: true,
    library: {
      books: library.books,
      readers: library.readers.filter((_, i) => i !== idx),
    },
  };
}

export function libraryDeleteShownReaders(
  library: LibraryData,
  filter: ReaderFilter
): { ok: true; library: LibraryData; deleted: number } {
  const kept = library.readers.filter((r) => !readerMatches(r, filter));
  return {
    ok: true,
    deleted: library.readers.length - kept.length,
    library: {
      books: library.books,
      readers: kept,
    },
  };
}

function buildReaderCriterionFilter(
  key: ReaderDeleteKey,
  text: string,
  range: DateRange
): ReaderFilter {
  const filter = createEmptyReaderFilter();
  if (key === "surname") filter.surname = text;
  else if (key === "name") filter.name = text;
  else if (key === "borrowed") filter.dates = range;
  return filter;
}

function readerCriterionError(
  key: ReaderDeleteKey,
  text: string,
  range: DateRange
): string | null {
  if (key === "borrowed") {
    if (!dateRangeLimited(range)) return "Enter at least one bound of the range.";
    return null;
  }
  if (text.length === 0) return "Enter the value that selects the records.";
  return null;
}

export function libraryCountReadersBy(
  library: LibraryData,
  key: ReaderDeleteKey,
  text: string,
  range: DateRange
): number {
  if (key === "code") {
    return libraryReaderByCode(library, text) ? 1 : 0;
  }
  const filter = buildReaderCriterionFilter(key, text, range);
  let count = 0;
  for (const reader of library.readers) {
    if (readerMatches(reader, filter)) count++;
  }
  return count;
}

export function libraryDeleteReadersBy(
  library: LibraryData,
  key: ReaderDeleteKey,
  text: string,
  range: DateRange
): { ok: true; library: LibraryData; deleted: number } | { ok: false; error: string } {
  const err = readerCriterionError(key, text, range);
  if (err) return { ok: false, error: err };

  if (key === "code") {
    const res = libraryDeleteReader(library, text);
    if (!res.ok) return res;
    return { ok: true, library: res.library, deleted: 1 };
  }

  const filter = buildReaderCriterionFilter(key, text, range);
  const kept = library.readers.filter((r) => !readerMatches(r, filter));
  return {
    ok: true,
    deleted: library.readers.length - kept.length,
    library: {
      books: library.books,
      readers: kept,
    },
  };
}

export function getBookViewRows(
  library: LibraryData,
  filter: BookFilter,
  sortKey: BookSortKey,
  descending: boolean
): Book[] {
  const sign = descending ? -1 : 1;
  const matched: { book: Book; index: number }[] = [];
  for (let i = 0; i < library.books.length; i++) {
    const book = library.books[i];
    if (bookMatches(book, filter)) {
      matched.push({ book, index: i });
    }
  }
  matched.sort((a, b) => {
    let cmp = 0;
    if (sortKey === "year") cmp = compareInt32(a.book.year, b.book.year);
    else if (sortKey === "price") cmp = compareInt32(a.book.priceCents, b.book.priceCents);
    else cmp = compareFolded(a.book.title, b.book.title);
    if (cmp !== 0) return sign * cmp;
    return a.index - b.index;
  });
  return matched.map((item) => item.book);
}

export function getReaderViewRows(
  library: LibraryData,
  filter: ReaderFilter,
  sortKey: ReaderSortKey,
  descending: boolean
): Reader[] {
  const sign = descending ? -1 : 1;
  const matched: { reader: Reader; index: number }[] = [];
  for (let i = 0; i < library.readers.length; i++) {
    const reader = library.readers[i];
    if (readerMatches(reader, filter)) {
      matched.push({ reader, index: i });
    }
  }
  matched.sort((a, b) => {
    let cmp = 0;
    if (sortKey === "name") cmp = compareFolded(a.reader.name, b.reader.name);
    else if (sortKey === "borrowed")
      cmp = compareDate(a.reader.loan.borrowed, b.reader.loan.borrowed);
    else cmp = compareFolded(a.reader.surname, b.reader.surname);
    if (cmp !== 0) return sign * cmp;
    return a.index - b.index;
  });
  return matched.map((item) => item.reader);
}

export function computeLibraryStatistics(library: LibraryData): LibraryStatistics {
  let borrowedCount = 0;
  let borrowedCents = 0;
  let totalCents = 0;

  const bookPrices = new Map<string, number>();
  for (const book of library.books) {
    totalCents += book.priceCents;
    bookPrices.set(book.isbn, book.priceCents);
  }

  for (const reader of library.readers) {
    const isbn = reader.loan.bookIsbn;
    if (isbn.length === 0) continue;
    borrowedCount += 1;
    const price = bookPrices.get(isbn);
    if (price !== undefined) {
      borrowedCents += price;
    }
  }

  const averageCents =
    library.books.length > 0 ? Math.trunc(totalCents / library.books.length) : 0;

  return {
    borrowedCount,
    borrowedCents,
    totalCents,
    averageCents,
  };
}
