import {
  BOOK_ISBN_CAPACITY,
  BOOK_TITLE_CAPACITY,
  Book,
  GENRE_COUNT,
  LibraryData,
  LibraryDate,
  MAX_BOOKS,
  MAX_READERS,
  PRICE_CENTS_MAX,
  READER_CODE_CAPACITY,
  READER_NAME_CAPACITY,
  READER_SURNAME_CAPACITY,
  Reader,
} from "./types";
import { formatPrice, isEmptyDate, isValidDate } from "./textUtils";

export const FILE_HEADER_SIZE = 16;
export const BOOK_RECORD_SIZE = 148;
export const READER_RECORD_SIZE = 128;

const textDecoder = new TextDecoder("utf-8", { fatal: false });
const textEncoder = new TextEncoder();

function readCStringField(
  bytes: Uint8Array,
  offset: number,
  capacity: number
): { ok: true; value: string } | { ok: false } {
  let nulPos = -1;
  for (let i = 0; i < capacity; i++) {
    if (bytes[offset + i] === 0) {
      nulPos = i;
      break;
    }
  }
  if (nulPos === -1) return { ok: false };
  const slice = bytes.subarray(offset, offset + nulPos);
  return { ok: true, value: textDecoder.decode(slice) };
}

function writeCStringField(
  target: Uint8Array,
  offset: number,
  capacity: number,
  value: string
): void {
  target.fill(0, offset, offset + capacity);
  const encoded = textEncoder.encode(value);
  const maxCopy = Math.min(encoded.length, capacity - 1);
  target.set(encoded.subarray(0, maxCopy), offset);
}

export function decodeBooksBin(
  bytes: Uint8Array,
  fileName = "books.bin"
): { ok: true; books: Book[] } | { ok: false; error: string } {
  if (bytes.byteLength < FILE_HEADER_SIZE) {
    return { ok: false, error: `The file is too short: ${fileName}.` };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const recordSize = view.getInt32(8, true);
  const count = view.getInt32(12, true);

  if (recordSize !== BOOK_RECORD_SIZE || count < 0 || count > MAX_BOOKS) {
    return { ok: false, error: `The file header is invalid: ${fileName}.` };
  }

  const expectedLength = FILE_HEADER_SIZE + count * BOOK_RECORD_SIZE;
  if (bytes.byteLength !== expectedLength) {
    return {
      ok: false,
      error: `The file length does not match the header: ${fileName}.`,
    };
  }

  const books: Book[] = [];
  for (let i = 0; i < count; i++) {
    const base = FILE_HEADER_SIZE + i * BOOK_RECORD_SIZE;
    const isbn = readCStringField(bytes, base + 0, BOOK_ISBN_CAPACITY);
    const title = readCStringField(bytes, base + 14, BOOK_TITLE_CAPACITY);
    if (!isbn.ok || !title.ok) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: A text field is not terminated.`,
      };
    }
    const year = view.getInt32(base + 136, true);
    const priceCents = view.getInt32(base + 140, true);
    const genre = view.getInt32(base + 144, true);

    if (genre < 0 || genre >= GENRE_COUNT) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: The book genre is invalid.`,
      };
    }
    if (priceCents < 0 || priceCents > PRICE_CENTS_MAX) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: The price must be from 0.00 to ${formatPrice(
          PRICE_CENTS_MAX
        )}.`,
      };
    }

    books.push({
      isbn: isbn.value,
      title: title.value,
      year,
      priceCents,
      genre,
    });
  }

  return { ok: true, books };
}

function readDate(view: DataView, offset: number): LibraryDate {
  return {
    year: view.getInt32(offset, true),
    month: view.getInt32(offset + 4, true),
    day: view.getInt32(offset + 8, true),
  };
}

function writeDate(view: DataView, offset: number, date: LibraryDate): void {
  view.setInt32(offset, date.year, true);
  view.setInt32(offset + 4, date.month, true);
  view.setInt32(offset + 8, date.day, true);
}

export function decodeReadersBin(
  bytes: Uint8Array,
  fileName = "readers.bin"
): { ok: true; readers: Reader[] } | { ok: false; error: string } {
  if (bytes.byteLength < FILE_HEADER_SIZE) {
    return { ok: false, error: `The file is too short: ${fileName}.` };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const recordSize = view.getInt32(8, true);
  const count = view.getInt32(12, true);

  if (recordSize !== READER_RECORD_SIZE || count < 0 || count > MAX_READERS) {
    return { ok: false, error: `The file header is invalid: ${fileName}.` };
  }

  const expectedLength = FILE_HEADER_SIZE + count * READER_RECORD_SIZE;
  if (bytes.byteLength !== expectedLength) {
    return {
      ok: false,
      error: `The file length does not match the header: ${fileName}.`,
    };
  }

  const readers: Reader[] = [];
  for (let i = 0; i < count; i++) {
    const base = FILE_HEADER_SIZE + i * READER_RECORD_SIZE;
    const code = readCStringField(bytes, base + 0, READER_CODE_CAPACITY);
    const surname = readCStringField(bytes, base + 8, READER_SURNAME_CAPACITY);
    const name = readCStringField(bytes, base + 48, READER_NAME_CAPACITY);
    const bookIsbn = readCStringField(bytes, base + 88, BOOK_ISBN_CAPACITY);
    if (!code.ok || !surname.ok || !name.ok || !bookIsbn.ok) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: A text field is not terminated.`,
      };
    }

    const borrowed = readDate(view, base + 104);
    const returned = readDate(view, base + 116);

    if (!isEmptyDate(borrowed) && !isValidDate(borrowed)) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: The date borrowed is not a valid date.`,
      };
    }
    if (!isEmptyDate(returned) && !isValidDate(returned)) {
      return {
        ok: false,
        error: `The stored data failed validation. ${fileName} record ${i + 1}: The return date is not a valid date.`,
      };
    }

    readers.push({
      code: code.value,
      surname: surname.value,
      name: name.value,
      loan: {
        bookIsbn: bookIsbn.value,
        borrowed,
        returned,
      },
    });
  }

  return { ok: true, readers };
}

export function decodeLibraryBins(
  booksBytes: Uint8Array,
  readersBytes: Uint8Array,
  booksFileName = "books.bin",
  readersFileName = "readers.bin"
): { ok: true; library: LibraryData } | { ok: false; error: string } {
  const decodedBooks = decodeBooksBin(booksBytes, booksFileName);
  if (!decodedBooks.ok) return decodedBooks;

  const decodedReaders = decodeReadersBin(readersBytes, readersFileName);
  if (!decodedReaders.ok) return decodedReaders;

  const isbnSet = new Set(decodedBooks.books.map((b) => b.isbn));
  const borrowedSet = new Set<string>();

  for (let i = 0; i < decodedReaders.readers.length; i++) {
    const isbn = decodedReaders.readers[i].loan.bookIsbn;
    if (isbn.length === 0) continue;
    if (!isbnSet.has(isbn)) {
      return {
        ok: false,
        error: `The stored data failed validation. ${readersFileName} record ${i + 1}: The borrowed book does not exist.`,
      };
    }
    if (borrowedSet.has(isbn)) {
      return {
        ok: false,
        error: `The stored data failed validation. ${readersFileName} record ${i + 1}: That book is already borrowed by another reader.`,
      };
    }
    borrowedSet.add(isbn);
  }

  return {
    ok: true,
    library: {
      books: decodedBooks.books,
      readers: decodedReaders.readers,
    },
  };
}

export function encodeBooksBin(books: Book[]): Uint8Array {
  const buffer = new Uint8Array(FILE_HEADER_SIZE + books.length * BOOK_RECORD_SIZE);
  const view = new DataView(buffer.buffer);
  view.setInt32(8, BOOK_RECORD_SIZE, true);
  view.setInt32(12, books.length, true);

  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const base = FILE_HEADER_SIZE + i * BOOK_RECORD_SIZE;
    writeCStringField(buffer, base + 0, BOOK_ISBN_CAPACITY, book.isbn);
    writeCStringField(buffer, base + 14, BOOK_TITLE_CAPACITY, book.title);
    view.setInt32(base + 136, book.year, true);
    view.setInt32(base + 140, book.priceCents, true);
    view.setInt32(base + 144, book.genre, true);
  }

  return buffer;
}

export function encodeReadersBin(readers: Reader[]): Uint8Array {
  const buffer = new Uint8Array(FILE_HEADER_SIZE + readers.length * READER_RECORD_SIZE);
  const view = new DataView(buffer.buffer);
  view.setInt32(8, READER_RECORD_SIZE, true);
  view.setInt32(12, readers.length, true);

  for (let i = 0; i < readers.length; i++) {
    const reader = readers[i];
    const base = FILE_HEADER_SIZE + i * READER_RECORD_SIZE;
    writeCStringField(buffer, base + 0, READER_CODE_CAPACITY, reader.code);
    writeCStringField(buffer, base + 8, READER_SURNAME_CAPACITY, reader.surname);
    writeCStringField(buffer, base + 48, READER_NAME_CAPACITY, reader.name);
    writeCStringField(buffer, base + 88, BOOK_ISBN_CAPACITY, reader.loan.bookIsbn);
    writeDate(view, base + 104, reader.loan.borrowed);
    writeDate(view, base + 116, reader.loan.returned);
  }

  return buffer;
}
