export const MAX_BOOKS = 1000;
export const MAX_READERS = 1000;
export const READER_CODE_CAPACITY = 8;
export const READER_SURNAME_CAPACITY = 40;
export const READER_NAME_CAPACITY = 40;
export const GENRE_COUNT = 20;
export const BOOK_ISBN_CAPACITY = 14;
export const BOOK_TITLE_CAPACITY = 120;
export const ISBN13_LENGTH = 13;
export const YEAR_MIN = 1900;
export const YEAR_MAX = 9999;
export const YEAR_AHEAD_MAX = 1;
export const CURRENT_YEAR = 2026;
export const PRICE_CENTS_MAX = 999999;

export const GENRE_NAMES: readonly string[] = [
  "Fantasy",
  "Science fiction",
  "Crime and mystery",
  "Thriller",
  "Horror",
  "Romance",
  "Historical fiction",
  "Classic literature",
  "Poetry",
  "Drama",
  "Children",
  "Young adult",
  "Biography",
  "History",
  "Popular science",
  "Philosophy",
  "Psychology",
  "Computing",
  "Travel",
  "Cooking",
] as const;

export interface Book {
  isbn: string;
  title: string;
  year: number;
  priceCents: number;
  genre: number;
}

export interface LibraryDate {
  year: number;
  month: number;
  day: number;
}

export interface Loan {
  bookIsbn: string;
  borrowed: LibraryDate;
  returned: LibraryDate;
}

export interface Reader {
  code: string;
  surname: string;
  name: string;
  loan: Loan;
}

export interface LibraryData {
  books: Book[];
  readers: Reader[];
}

export interface NumberRange {
  from: number | null;
  to: number | null;
}

export interface DateRange {
  from: LibraryDate;
  to: LibraryDate;
}

export interface BookFilter {
  title: string;
  years: NumberRange;
  prices: NumberRange;
}

export interface ReaderFilter {
  surname: string;
  name: string;
  dates: DateRange;
}

export type BookSortKey = "title" | "year" | "price";
export type ReaderSortKey = "surname" | "name" | "borrowed";

export type BookFilterKind = "title" | "year" | "price";
export type ReaderFilterKind = "surname" | "name" | "borrowed";

export type BookDeleteKey = "isbn" | "title" | "year" | "price";
export type ReaderDeleteKey = "code" | "surname" | "name" | "borrowed";

export interface LibraryStatistics {
  borrowedCount: number;
  borrowedCents: number;
  totalCents: number;
  averageCents: number;
}

export type DatasetId = "demo" | "large" | "empty";

export const EMPTY_DATE: LibraryDate = { year: 0, month: 0, day: 0 };

export function createEmptyBookFilter(): BookFilter {
  return {
    title: "",
    years: { from: null, to: null },
    prices: { from: null, to: null },
  };
}

export function createEmptyReaderFilter(): ReaderFilter {
  return {
    surname: "",
    name: "",
    dates: { from: { ...EMPTY_DATE }, to: { ...EMPTY_DATE } },
  };
}
