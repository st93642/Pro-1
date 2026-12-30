"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Upload, X } from "lucide-react";
import {
  Book,
  BookDeleteKey,
  GENRE_NAMES,
  LibraryData,
  ReaderDeleteKey,
} from "@/lib/library/types";
import {
  libraryCountBooksBy,
  libraryCountReadersBy,
} from "@/lib/library/engine";
import {
  parseDateBounds,
  parseNumberBounds,
  pluralWord,
} from "@/lib/library/textUtils";

export interface BookFormValues {
  isbn: string;
  title: string;
  year: string;
  price: string;
  genre: number;
}

export interface ReaderFormValues {
  code: string;
  surname: string;
  name: string;
  bookIsbn: string;
  dateBorrowed: string;
  returnDate: string;
}

export type ActiveDialog =
  | { type: "none" }
  | { type: "bookForm"; mode: "add" | "edit"; initial: BookFormValues; error: string }
  | { type: "readerForm"; mode: "add" | "edit"; initial: ReaderFormValues; error: string }
  | {
      type: "confirmDelete";
      pane: "books" | "readers";
      shown: boolean;
      targetKey: string;
      question: string;
    }
  | {
      type: "deleteByBooks";
      key: BookDeleteKey;
      initialValue: string;
    }
  | {
      type: "deleteByReaders";
      key: ReaderDeleteKey;
      initialValue: string;
    }
  | {
      type: "unsavedGuard";
      message: string;
    }
  | {
      type: "importBin";
    };

export interface LibraryDialogsProps {
  dialog: ActiveDialog;
  library: LibraryData;
  availableBooksForLoan: Book[];
  onClose: () => void;
  onSubmitBook: (mode: "add" | "edit", values: BookFormValues) => void;
  onSubmitReader: (mode: "add" | "edit", values: ReaderFormValues) => void;
  onConfirmDelete: (pane: "books" | "readers", shown: boolean, targetKey: string) => void;
  onConfirmDeleteByBooks: (
    key: BookDeleteKey,
    text: string,
    boundA: string,
    boundB: string
  ) => void;
  onConfirmDeleteByReaders: (
    key: ReaderDeleteKey,
    text: string,
    boundA: string,
    boundB: string
  ) => void;
  onUnsavedChoice: (choice: "save" | "discard" | "cancel") => void;
  onImportBins: (booksFile: File, readersFile: File) => Promise<string | null>;
}

const BOOK_DELETE_CAPTION: Record<BookDeleteKey, string> = {
  isbn: "ISBN",
  title: "title",
  year: "year range",
  price: "price range",
};

const READER_DELETE_CAPTION: Record<ReaderDeleteKey, string> = {
  code: "code",
  surname: "surname",
  name: "name",
  borrowed: "borrowed range",
};

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.14 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[1px] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        initial={{ opacity: 0, scale: 0.97, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <h3
            className="text-sm font-semibold text-slate-900 dark:text-slate-50"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </motion.div>
    </motion.div>
  );
}

function InlineError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mt-3 flex items-start gap-2 rounded-md border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300"
    >
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function BookFormModal({
  mode,
  initial,
  error,
  onClose,
  onSubmit,
}: {
  mode: "add" | "edit";
  initial: BookFormValues;
  error: string;
  onClose: () => void;
  onSubmit: (mode: "add" | "edit", values: BookFormValues) => void;
}) {
  const [form, setForm] = useState<BookFormValues>(initial);
  const [localError, setLocalError] = useState(error);

  useEffect(() => {
    setLocalError(error);
  }, [error]);

  function update<K extends keyof BookFormValues>(key: K, value: BookFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setLocalError("");
  }

  return (
    <ModalShell title={mode === "add" ? "Add book" : "Edit book"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(mode, form);
        }}
        className="space-y-3"
      >
        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="book-isbn" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            ISBN
          </label>
          <input
            id="book-isbn"
            type="text"
            value={form.isbn}
            readOnly={mode === "edit"}
            onChange={(e) => update("isbn", e.target.value)}
            placeholder="13 digits (e.g. 9780132350884)"
            className={`h-9 rounded-md border px-3 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 ${
              mode === "edit"
                ? "border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            }`}
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="book-title" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Title
          </label>
          <input
            id="book-title"
            type="text"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="Book title"
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="book-year" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Year
          </label>
          <input
            id="book-year"
            type="text"
            value={form.year}
            onChange={(e) => update("year", e.target.value)}
            placeholder="1900 to 2027"
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="book-price" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Price (EUR)
          </label>
          <input
            id="book-price"
            type="text"
            value={form.price}
            onChange={(e) => update("price", e.target.value)}
            placeholder="0.00 to 9999.99"
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="book-genre" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Genre
          </label>
          <select
            id="book-genre"
            value={form.genre}
            onChange={(e) => update("genre", Number(e.target.value))}
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value={-1}>Choose a genre...</option>
            {GENRE_NAMES.map((name, idx) => (
              <option key={name} value={idx}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <InlineError message={localError} />

        <div className="pt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors cursor-pointer"
          >
            {mode === "add" ? "Add book" : "Apply"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ReaderFormModal({
  mode,
  initial,
  error,
  availableBooks,
  onClose,
  onSubmit,
}: {
  mode: "add" | "edit";
  initial: ReaderFormValues;
  error: string;
  availableBooks: Book[];
  onClose: () => void;
  onSubmit: (mode: "add" | "edit", values: ReaderFormValues) => void;
}) {
  const [form, setForm] = useState<ReaderFormValues>(initial);
  const [localError, setLocalError] = useState(error);

  useEffect(() => {
    setLocalError(error);
  }, [error]);

  function update<K extends keyof ReaderFormValues>(key: K, value: ReaderFormValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setLocalError("");
  }

  return (
    <ModalShell title={mode === "add" ? "Add reader" : "Edit reader"} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(mode, form);
        }}
        className="space-y-3"
      >
        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="reader-code" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Code
          </label>
          <input
            id="reader-code"
            type="text"
            value={form.code}
            readOnly={mode === "edit"}
            onChange={(e) => update("code", e.target.value)}
            placeholder="1 to 7 characters (e.g. R001)"
            className={`h-9 rounded-md border px-3 text-xs font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600 ${
              mode === "edit"
                ? "border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 cursor-not-allowed"
                : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
            }`}
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="reader-surname" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Surname
          </label>
          <input
            id="reader-surname"
            type="text"
            value={form.surname}
            onChange={(e) => update("surname", e.target.value)}
            placeholder="Surname"
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-[110px_1fr] items-center gap-3">
          <label htmlFor="reader-name" className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Name
          </label>
          <input
            id="reader-name"
            type="text"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            placeholder="Name"
            className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="grid grid-cols-[110px_1fr] items-center gap-3">
            <label htmlFor="reader-isbn" className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Book ISBN
            </label>
            <input
              id="reader-isbn"
              list="available-loan-books"
              type="text"
              value={form.bookIsbn}
              onChange={(e) => update("bookIsbn", e.target.value)}
              placeholder="Leave empty for no loan"
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <datalist id="available-loan-books">
              {availableBooks.slice(0, 200).map((b) => (
                <option key={b.isbn} value={b.isbn}>
                  {b.title}
                </option>
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-[110px_1fr] items-center gap-3">
            <label
              htmlFor="reader-borrowed"
              className="text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Date borrowed
            </label>
            <input
              id="reader-borrowed"
              type="text"
              value={form.dateBorrowed}
              onChange={(e) => update("dateBorrowed", e.target.value)}
              placeholder="DD.MM.YYYY"
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-[110px_1fr] items-center gap-3">
            <label
              htmlFor="reader-return"
              className="text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Return date
            </label>
            <input
              id="reader-return"
              type="text"
              value={form.returnDate}
              onChange={(e) => update("returnDate", e.target.value)}
              placeholder="DD.MM.YYYY"
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <InlineError message={localError} />

        <div className="pt-3 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors cursor-pointer"
          >
            {mode === "add" ? "Add reader" : "Apply"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function DeleteByBooksModal({
  deleteKey,
  initialValue,
  library,
  onClose,
  onConfirm,
}: {
  deleteKey: BookDeleteKey;
  initialValue: string;
  library: LibraryData;
  onClose: () => void;
  onConfirm: (key: BookDeleteKey, text: string, boundA: string, boundB: string) => void;
}) {
  const isRange = deleteKey === "year" || deleteKey === "price";
  const [value, setValue] = useState(initialValue);
  const [boundA, setBoundA] = useState("");
  const [boundB, setBoundB] = useState("");

  const isEmpty = isRange ? boundA.length === 0 && boundB.length === 0 : value.length === 0;
  let error = "";
  let matched = 0;

  if (!isEmpty) {
    if (isRange) {
      const parsed = parseNumberBounds(boundA, boundB, deleteKey);
      if (!parsed.ok) {
        error = parsed.error;
      } else {
        matched = libraryCountBooksBy(library, deleteKey, "", parsed.range);
      }
    } else {
      matched = libraryCountBooksBy(library, deleteKey, value, { from: null, to: null });
    }
  }

  const caption = BOOK_DELETE_CAPTION[deleteKey];

  return (
    <ModalShell title={`Delete books by ${caption}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (matched > 0 && !error) {
            onConfirm(deleteKey, value, boundA, boundB);
          }
        }}
        className="space-y-3"
      >
        {isRange ? (
          <>
            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="del-book-from" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                From
              </label>
              <input
                id="del-book-from"
                type="text"
                value={boundA}
                onChange={(e) => setBoundA(e.target.value)}
                placeholder={deleteKey === "year" ? "Start year" : "Min EUR"}
                className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="del-book-to" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                To
              </label>
              <input
                id="del-book-to"
                type="text"
                value={boundB}
                onChange={(e) => setBoundB(e.target.value)}
                placeholder={deleteKey === "year" ? "End year" : "Max EUR"}
                className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-[100px_1fr] items-center gap-3">
            <label htmlFor="del-book-val" className="text-xs font-medium text-slate-600 dark:text-slate-300 capitalize">
              {caption}
            </label>
            <input
              id="del-book-val"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={deleteKey === "isbn" ? "13-digit ISBN" : "Part of title"}
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}

        <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums pt-1">
          {isEmpty
            ? `Enter the ${caption} to delete by.`
            : matched === 1
            ? `1 ${pluralWord(matched, "book", "books")} matches.`
            : `${matched} ${pluralWord(matched, "book", "books")} match.`}
        </p>

        <InlineError message={error} />

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={matched === 0 || error.length > 0}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function DeleteByReadersModal({
  deleteKey,
  initialValue,
  library,
  onClose,
  onConfirm,
}: {
  deleteKey: ReaderDeleteKey;
  initialValue: string;
  library: LibraryData;
  onClose: () => void;
  onConfirm: (key: ReaderDeleteKey, text: string, boundA: string, boundB: string) => void;
}) {
  const isRange = deleteKey === "borrowed";
  const [value, setValue] = useState(initialValue);
  const [boundA, setBoundA] = useState("");
  const [boundB, setBoundB] = useState("");

  const isEmpty = isRange ? boundA.length === 0 && boundB.length === 0 : value.length === 0;
  let error = "";
  let matched = 0;

  if (!isEmpty) {
    if (isRange) {
      const parsed = parseDateBounds(boundA, boundB);
      if (!parsed.ok) {
        error = parsed.error;
      } else {
        matched = libraryCountReadersBy(library, deleteKey, "", parsed.range);
      }
    } else {
      matched = libraryCountReadersBy(library, deleteKey, value, {
        from: { year: 0, month: 0, day: 0 },
        to: { year: 0, month: 0, day: 0 },
      });
    }
  }

  const caption = READER_DELETE_CAPTION[deleteKey];

  return (
    <ModalShell title={`Delete readers by ${caption}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (matched > 0 && !error) {
            onConfirm(deleteKey, value, boundA, boundB);
          }
        }}
        className="space-y-3"
      >
        {isRange ? (
          <>
            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="del-reader-from" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                From
              </label>
              <input
                id="del-reader-from"
                type="text"
                value={boundA}
                onChange={(e) => setBoundA(e.target.value)}
                placeholder="DD.MM.YYYY"
                className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="grid grid-cols-[100px_1fr] items-center gap-3">
              <label htmlFor="del-reader-to" className="text-xs font-medium text-slate-600 dark:text-slate-300">
                To
              </label>
              <input
                id="del-reader-to"
                type="text"
                value={boundB}
                onChange={(e) => setBoundB(e.target.value)}
                placeholder="DD.MM.YYYY"
                className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-[100px_1fr] items-center gap-3">
            <label htmlFor="del-reader-val" className="text-xs font-medium text-slate-600 dark:text-slate-300 capitalize">
              {caption}
            </label>
            <input
              id="del-reader-val"
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={deleteKey === "code" ? "Reader code" : `Part of ${caption}`}
              className="h-9 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        )}

        <p className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums pt-1">
          {isEmpty
            ? `Enter the ${caption} to delete by.`
            : matched === 1
            ? `1 ${pluralWord(matched, "reader", "readers")} matches.`
            : `${matched} ${pluralWord(matched, "reader", "readers")} match.`}
        </p>

        <InlineError message={error} />

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={matched === 0 || error.length > 0}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            Delete
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function ImportBinModal({
  onClose,
  onImport,
}: {
  onClose: () => void;
  onImport: (booksFile: File, readersFile: File) => Promise<string | null>;
}) {
  const [booksFile, setBooksFile] = useState<File | null>(null);
  const [readersFile, setReadersFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!booksFile || !readersFile) {
      setError("Select both books.bin and readers.bin to import.");
      return;
    }
    setBusy(true);
    setError("");
    const resultError = await onImport(booksFile, readersFile);
    setBusy(false);
    if (resultError) {
      setError(resultError);
    }
  }

  return (
    <ModalShell title="Import binary dataset (.bin)" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Load a pair of Project-1 little-endian binary files (148-byte{" "}
          <span className="font-mono">books.bin</span> and 128-byte{" "}
          <span className="font-mono">readers.bin</span>) into the current workspace.
        </p>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="import-books-bin"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              books.bin
            </label>
            <input
              id="import-books-bin"
              type="file"
              accept=".bin"
              onChange={(e) => {
                setBooksFile(e.target.files?.[0] ?? null);
                setError("");
              }}
              className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-200 dark:file:border-slate-700 file:bg-slate-50 dark:file:bg-slate-800 file:text-xs file:font-medium file:text-slate-700 dark:file:text-slate-200 hover:file:bg-slate-100 dark:hover:file:bg-slate-700"
            />
          </div>

          <div>
            <label
              htmlFor="import-readers-bin"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              readers.bin
            </label>
            <input
              id="import-readers-bin"
              type="file"
              accept=".bin"
              onChange={(e) => {
                setReadersFile(e.target.files?.[0] ?? null);
                setError("");
              }}
              className="block w-full text-xs text-slate-600 dark:text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-200 dark:file:border-slate-700 file:bg-slate-50 dark:file:bg-slate-800 file:text-xs file:font-medium file:text-slate-700 dark:file:text-slate-200 hover:file:bg-slate-100 dark:hover:file:bg-slate-700"
            />
          </div>
        </div>

        <InlineError message={error} />

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || !booksFile || !readersFile}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{busy ? "Importing..." : "Import files"}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export default function LibraryDialogs(props: LibraryDialogsProps) {
  const { dialog } = props;

  return (
    <AnimatePresence>
      {dialog.type === "bookForm" && (
        <BookFormModal
          key={`book-${dialog.mode}-${dialog.initial.isbn}`}
          mode={dialog.mode}
          initial={dialog.initial}
          error={dialog.error}
          onClose={props.onClose}
          onSubmit={props.onSubmitBook}
        />
      )}

      {dialog.type === "readerForm" && (
        <ReaderFormModal
          key={`reader-${dialog.mode}-${dialog.initial.code}`}
          mode={dialog.mode}
          initial={dialog.initial}
          error={dialog.error}
          availableBooks={props.availableBooksForLoan}
          onClose={props.onClose}
          onSubmit={props.onSubmitReader}
        />
      )}

      {dialog.type === "confirmDelete" && (
        <ModalShell
          key="confirm-delete"
          title={
            dialog.shown
              ? "Delete shown"
              : dialog.pane === "books"
              ? "Delete book"
              : "Delete reader"
          }
          onClose={props.onClose}
        >
          <p className="text-sm text-slate-700 dark:text-slate-200">{dialog.question}</p>
          <div className="pt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={props.onClose}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                props.onConfirmDelete(dialog.pane, dialog.shown, dialog.targetKey)
              }
              className="px-4 py-2 text-xs font-semibold rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
            >
              Delete
            </button>
          </div>
        </ModalShell>
      )}

      {dialog.type === "deleteByBooks" && (
        <DeleteByBooksModal
          key={`del-by-books-${dialog.key}`}
          deleteKey={dialog.key}
          initialValue={dialog.initialValue}
          library={props.library}
          onClose={props.onClose}
          onConfirm={props.onConfirmDeleteByBooks}
        />
      )}

      {dialog.type === "deleteByReaders" && (
        <DeleteByReadersModal
          key={`del-by-readers-${dialog.key}`}
          deleteKey={dialog.key}
          initialValue={dialog.initialValue}
          library={props.library}
          onClose={props.onClose}
          onConfirm={props.onConfirmDeleteByReaders}
        />
      )}

      {dialog.type === "unsavedGuard" && (
        <ModalShell
          key="unsaved-guard"
          title="Unsaved changes"
          onClose={() => props.onUnsavedChoice("cancel")}
        >
          <p className="text-sm text-slate-700 dark:text-slate-200">{dialog.message}</p>
          <div className="pt-5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => props.onUnsavedChoice("cancel")}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => props.onUnsavedChoice("discard")}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={() => props.onUnsavedChoice("save")}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Save
            </button>
          </div>
        </ModalShell>
      )}

      {dialog.type === "importBin" && (
        <ImportBinModal
          key="import-bin"
          onClose={props.onClose}
          onImport={props.onImportBins}
        />
      )}
    </AnimatePresence>
  );
}
