"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BOOK_ISBN_CAPACITY,
  BOOK_TITLE_CAPACITY,
  Book,
  BookDeleteKey,
  BookFilter,
  BookFilterKind,
  BookSortKey,
  DatasetId,
  EMPTY_DATE,
  GENRE_COUNT,
  LibraryData,
  READER_CODE_CAPACITY,
  READER_NAME_CAPACITY,
  READER_SURNAME_CAPACITY,
  Reader,
  ReaderDeleteKey,
  ReaderFilter,
  ReaderFilterKind,
  ReaderSortKey,
  createEmptyBookFilter,
  createEmptyReaderFilter,
} from "@/lib/library/types";
import {
  checkBookTitle,
  checkIsbn,
  computeLibraryStatistics,
  getBookViewRows,
  getReaderViewRows,
  libraryAddBook,
  libraryAddReader,
  libraryBookByIsbn,
  libraryBookDeleteRefusal,
  libraryDeleteBook,
  libraryDeleteBooksBy,
  libraryDeleteReader,
  libraryDeleteReadersBy,
  libraryDeleteShownBooks,
  libraryDeleteShownReaders,
  libraryEditBook,
  libraryEditReader,
  libraryReaderByCode,
  libraryShownBookDeleteRefusal,
} from "@/lib/library/engine";
import {
  formDate,
  formatPrice,
  parseDate,
  parseDateBounds,
  parseIntText,
  parseNumberBounds,
  parsePrice,
  pluralWord,
  utf8ByteLength,
} from "@/lib/library/textUtils";
import {
  decodeLibraryBins,
  encodeBooksBin,
  encodeReadersBin,
} from "@/lib/library/binaryCodec";
import {
  clearSavedLibrary,
  downloadBinaryFile,
  loadActiveDatasetId,
  loadSavedLibrary,
  loadStoredLocale,
  loadStoredTheme,
  saveActiveDatasetId,
  saveLibraryToLocal,
  saveStoredLocale,
  saveStoredTheme,
} from "@/lib/library/storage";
import { DEMO_STRINGS, DemoLocale } from "@/lib/library/i18n";
import TopCommandBar from "./TopCommandBar";
import BooksPane from "./BooksPane";
import ReadersPane from "./ReadersPane";
import StatsStatusBar from "./StatsStatusBar";
import LibraryDialogs, {
  ActiveDialog,
  BookFormValues,
  ReaderFormValues,
} from "./LibraryDialogs";

const DATASET_LABELS: Record<DatasetId, string> = {
  demo: "Demo dataset",
  large: "Large dataset",
  empty: "Empty library",
};

type PendingAction =
  | { type: "switchDataset"; target: DatasetId }
  | { type: "resetDataset" }
  | { type: "importBin" }
  | null;

function formatCountStatus(verb: string, lib: LibraryData): string {
  const b = lib.books.length;
  const r = lib.readers.length;
  return `${verb} ${b} ${pluralWord(b, "book", "books")} and ${r} ${pluralWord(
    r,
    "reader",
    "readers"
  )}.`;
}

export default function LibraryWorkspace() {
  const [datasetId, setDatasetId] = useState<DatasetId>("demo");
  const [library, setLibrary] = useState<LibraryData>({ books: [], readers: [] });
  const [loading, setLoading] = useState(true);
  const [unsaved, setUnsaved] = useState(false);
  const [statusOk, setStatusOk] = useState(true);
  const [statusText, setStatusText] = useState("Loading dataset...");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [locale, setLocale] = useState<DemoLocale>("en");

  // Books view state
  const [bookFilterKind, setBookFilterKind] = useState<BookFilterKind>("title");
  const [bookQuery, setBookQuery] = useState("");
  const [bookBoundA, setBookBoundA] = useState("");
  const [bookBoundB, setBookBoundB] = useState("");
  const [appliedBookFilter, setAppliedBookFilter] = useState<BookFilter>(createEmptyBookFilter);
  const [bookSortKey, setBookSortKey] = useState<BookSortKey>("title");
  const [bookSortDesc, setBookSortDesc] = useState(false);
  const [selectedBookIsbn, setSelectedBookIsbn] = useState("");

  // Readers view state
  const [readerFilterKind, setReaderFilterKind] = useState<ReaderFilterKind>("surname");
  const [readerQuery, setReaderQuery] = useState("");
  const [readerBoundA, setReaderBoundA] = useState("");
  const [readerBoundB, setReaderBoundB] = useState("");
  const [appliedReaderFilter, setAppliedReaderFilter] =
    useState<ReaderFilter>(createEmptyReaderFilter);
  const [readerSortKey, setReaderSortKey] = useState<ReaderSortKey>("surname");
  const [readerSortDesc, setReaderSortDesc] = useState(false);
  const [selectedReaderCode, setSelectedReaderCode] = useState("");

  // Modal & pending action state
  const [dialog, setDialog] = useState<ActiveDialog>({ type: "none" });
  const pendingActionRef = useRef<PendingAction>(null);

  const setStatus = useCallback((ok: boolean, message: string) => {
    setStatusOk(ok);
    setStatusText(message);
  }, []);

  const resetFilters = useCallback(() => {
    setBookFilterKind("title");
    setBookQuery("");
    setBookBoundA("");
    setBookBoundB("");
    setAppliedBookFilter(createEmptyBookFilter());

    setReaderFilterKind("surname");
    setReaderQuery("");
    setReaderBoundA("");
    setReaderBoundB("");
    setAppliedReaderFilter(createEmptyReaderFilter());
  }, []);

  const loadDataset = useCallback(
    async (target: DatasetId, forceFromBin = false) => {
      setLoading(true);
      setDialog({ type: "none" });
      resetFilters();
      setDatasetId(target);
      saveActiveDatasetId(target);

      if (!forceFromBin) {
        const cached = loadSavedLibrary(target);
        if (cached) {
          setLibrary(cached);
          setUnsaved(false);
          setStatus(true, `${formatCountStatus("Loaded", cached)} (browser storage)`);
          setLoading(false);
          return;
        }
      }

      try {
        const response = await fetch(`/api/datasets?name=${encodeURIComponent(target)}`, {
          cache: "no-store",
        });
        const payload = (await response.json()) as {
          library?: LibraryData;
          error?: string;
        };

        if (!response.ok || !payload.library) {
          setLibrary({ books: [], readers: [] });
          setUnsaved(false);
          setStatus(false, payload.error ?? "Failed to load binary dataset.");
          setLoading(false);
          return;
        }

        saveLibraryToLocal(target, payload.library);
        setLibrary(payload.library);
        setUnsaved(false);
        setStatus(
          true,
          forceFromBin
            ? `${formatCountStatus("Reset to original .bin:", payload.library)}`
            : formatCountStatus("Loaded", payload.library)
        );
      } catch {
        setLibrary({ books: [], readers: [] });
        setUnsaved(false);
        setStatus(false, "Could not reach dataset API route.");
      } finally {
        setLoading(false);
      }
    },
    [resetFilters, setStatus]
  );

  // Hydrate theme, locale, and initial dataset on mount
  useEffect(() => {
    const initialTheme = loadStoredTheme();
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    setLocale(loadStoredLocale());

    const initialDataset = loadActiveDatasetId();
    void loadDataset(initialDataset, false);
  }, [loadDataset]);

  // Derived sorted & filtered views
  const shownBooks = useMemo(
    () => getBookViewRows(library, appliedBookFilter, bookSortKey, bookSortDesc),
    [library, appliedBookFilter, bookSortKey, bookSortDesc]
  );

  const shownReaders = useMemo(
    () => getReaderViewRows(library, appliedReaderFilter, readerSortKey, readerSortDesc),
    [library, appliedReaderFilter, readerSortKey, readerSortDesc]
  );

  // Keep selections synced with visible rows (exact guiRecordsSync behavior)
  useEffect(() => {
    if (shownBooks.length === 0) {
      if (selectedBookIsbn !== "") setSelectedBookIsbn("");
      return;
    }
    if (!shownBooks.some((b) => b.isbn === selectedBookIsbn)) {
      setSelectedBookIsbn(shownBooks[0].isbn);
    }
  }, [shownBooks, selectedBookIsbn]);

  useEffect(() => {
    if (shownReaders.length === 0) {
      if (selectedReaderCode !== "") setSelectedReaderCode("");
      return;
    }
    if (!shownReaders.some((r) => r.code === selectedReaderCode)) {
      setSelectedReaderCode(shownReaders[0].code);
    }
  }, [shownReaders, selectedReaderCode]);

  const stats = useMemo(() => computeLibraryStatistics(library), [library]);

  const isbnToTitle = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of library.books) map.set(b.isbn, b.title);
    return map;
  }, [library.books]);

  const borrowedIsbnToHolder = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of library.readers) {
      if (r.loan.bookIsbn.length > 0) {
        map.set(r.loan.bookIsbn, `${r.surname} ${r.name} (${r.code})`);
      }
    }
    return map;
  }, [library.readers]);

  const availableBooksForLoan = useMemo(() => {
    const editingCode =
      dialog.type === "readerForm" && dialog.mode === "edit" ? dialog.initial.code : null;
    const heldByOthers = new Set<string>();
    for (const r of library.readers) {
      if (r.loan.bookIsbn && r.code !== editingCode) {
        heldByOthers.add(r.loan.bookIsbn);
      }
    }
    return library.books.filter((b) => !heldByOthers.has(b.isbn));
  }, [library.books, library.readers, dialog]);

  const handleSave = useCallback((): boolean => {
    const res = saveLibraryToLocal(datasetId, library);
    if (!res.ok) {
      setStatus(false, res.error);
      return false;
    }
    setUnsaved(false);
    setStatus(true, formatCountStatus("Saved", library));
    return true;
  }, [datasetId, library, setStatus]);

  // Ctrl+S / Cmd+S shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (unsaved) handleSave();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [unsaved, handleSave]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    saveStoredTheme(next);
  }

  function toggleLocale() {
    const next: DemoLocale = locale === "en" ? "ru" : "en";
    setLocale(next);
    saveStoredLocale(next);
  }

  function applyMutation(nextLibrary: LibraryData, message?: string) {
    setLibrary(nextLibrary);
    setUnsaved(true);
    setStatus(true, message ?? "Change applied. Press Save to write to browser storage.");
  }

  // Book filter evaluation (exact runSearch semantics: invalid keeps previous filter & shows red status)
  const evaluateBookFilter = useCallback(
    (kind: BookFilterKind, query: string, boundA: string, boundB: string) => {
      const next = createEmptyBookFilter();
      if (kind === "title") {
        next.title = query;
      } else {
        const parsed = parseNumberBounds(boundA, boundB, kind);
        if (!parsed.ok) {
          setStatus(false, parsed.error);
          return;
        }
        if (kind === "year") next.years = parsed.range;
        else next.prices = parsed.range;
      }
      setAppliedBookFilter(next);
      const shown = getBookViewRows(library, next, bookSortKey, bookSortDesc).length;
      setStatus(
        true,
        `Showing ${shown} of ${library.books.length} ${pluralWord(
          library.books.length,
          "book",
          "books"
        )}.`
      );
    },
    [library, bookSortKey, bookSortDesc, setStatus]
  );

  // Reader filter evaluation
  const evaluateReaderFilter = useCallback(
    (kind: ReaderFilterKind, query: string, boundA: string, boundB: string) => {
      const next = createEmptyReaderFilter();
      if (kind === "surname") {
        next.surname = query;
      } else if (kind === "name") {
        next.name = query;
      } else {
        const parsed = parseDateBounds(boundA, boundB);
        if (!parsed.ok) {
          setStatus(false, parsed.error);
          return;
        }
        next.dates = parsed.range;
      }
      setAppliedReaderFilter(next);
      const shown = getReaderViewRows(library, next, readerSortKey, readerSortDesc).length;
      setStatus(
        true,
        `Showing ${shown} of ${library.readers.length} ${pluralWord(
          library.readers.length,
          "reader",
          "readers"
        )}.`
      );
    },
    [library, readerSortKey, readerSortDesc, setStatus]
  );

  // Guarded workspace actions
  function executeOrGuard(action: PendingAction, promptMessage: string) {
    if (!unsaved) {
      runPendingAction(action);
      return;
    }
    pendingActionRef.current = action;
    setDialog({ type: "unsavedGuard", message: promptMessage });
  }

  function runPendingAction(action: PendingAction) {
    if (!action) return;
    if (action.type === "switchDataset") {
      void loadDataset(action.target, false);
    } else if (action.type === "resetDataset") {
      clearSavedLibrary(datasetId);
      void loadDataset(datasetId, true);
    } else if (action.type === "importBin") {
      setDialog({ type: "importBin" });
    }
  }

  function handleUnsavedChoice(choice: "save" | "discard" | "cancel") {
    const action = pendingActionRef.current;
    pendingActionRef.current = null;
    setDialog({ type: "none" });
    if (choice === "cancel") return;
    if (choice === "save") {
      if (!handleSave()) return;
    }
    runPendingAction(action);
  }

  // Book actions
  function handleBooksShowAll() {
    setBookQuery("");
    setBookBoundA("");
    setBookBoundB("");
    setAppliedBookFilter(createEmptyBookFilter());
    setStatus(
      true,
      `Showing ${library.books.length} of ${library.books.length} ${pluralWord(
        library.books.length,
        "book",
        "books"
      )}.`
    );
  }

  function handleBooksSort(key: BookSortKey) {
    if (bookSortKey === key) {
      setBookSortDesc((prev) => !prev);
    } else {
      setBookSortKey(key);
      setBookSortDesc(false);
    }
  }

  function openAddBook() {
    setDialog({
      type: "bookForm",
      mode: "add",
      initial: { isbn: "", title: "", year: "", price: "", genre: -1 },
      error: "",
    });
  }

  function openEditBook() {
    const book = libraryBookByIsbn(library, selectedBookIsbn);
    if (!book) return;
    setDialog({
      type: "bookForm",
      mode: "edit",
      initial: {
        isbn: book.isbn,
        title: book.title,
        year: String(book.year),
        price: formatPrice(book.priceCents),
        genre: book.genre,
      },
      error: "",
    });
  }

  function handleSubmitBook(mode: "add" | "edit", values: BookFormValues) {
    const setFormErr = (error: string) =>
      setDialog({ type: "bookForm", mode, initial: values, error });

    if (utf8ByteLength(values.isbn) >= BOOK_ISBN_CAPACITY) {
      return setFormErr("The ISBN is too long.");
    }
    const isbnErr = checkIsbn(values.isbn);
    if (isbnErr) return setFormErr(isbnErr);

    if (utf8ByteLength(values.title) >= BOOK_TITLE_CAPACITY) {
      return setFormErr("The book title is too long.");
    }
    const titleErr = checkBookTitle(values.title);
    if (titleErr) return setFormErr(titleErr);

    const parsedYear = parseIntText(values.year);
    if (!parsedYear.ok) return setFormErr("Year is not a whole number.");

    const parsedPrice = parsePrice(values.price);
    if (!parsedPrice.ok) return setFormErr("Price is not a valid price.");

    if (values.genre < 0 || values.genre >= GENRE_COUNT) {
      return setFormErr("Choose a genre.");
    }

    const record: Book = {
      isbn: values.isbn,
      title: values.title,
      year: parsedYear.value,
      priceCents: parsedPrice.cents,
      genre: values.genre,
    };

    const result =
      mode === "add"
        ? libraryAddBook(library, record)
        : libraryEditBook(library, record);

    if (!result.ok) {
      return setFormErr(result.error);
    }

    setSelectedBookIsbn(record.isbn);
    setDialog({ type: "none" });
    applyMutation(result.library);
  }

  function openDeleteBook(shown: boolean) {
    const refusal = shown
      ? libraryShownBookDeleteRefusal(library, appliedBookFilter)
      : libraryBookDeleteRefusal(library, selectedBookIsbn);
    if (refusal) {
      setStatus(false, refusal);
      return;
    }
    if (!shown && !selectedBookIsbn) return;
    if (shown && shownBooks.length === 0) return;

    const question = shown
      ? `Delete ${shownBooks.length} shown ${pluralWord(shownBooks.length, "book", "books")}?`
      : `Delete ISBN ${selectedBookIsbn}?`;

    setDialog({
      type: "confirmDelete",
      pane: "books",
      shown,
      targetKey: selectedBookIsbn,
      question,
    });
  }

  function openDeleteBooksBy(key: BookDeleteKey) {
    setDialog({
      type: "deleteByBooks",
      key,
      initialValue: key === "isbn" ? selectedBookIsbn : "",
    });
  }

  // Reader actions
  function handleReadersShowAll() {
    setReaderQuery("");
    setReaderBoundA("");
    setReaderBoundB("");
    setAppliedReaderFilter(createEmptyReaderFilter());
    setStatus(
      true,
      `Showing ${library.readers.length} of ${library.readers.length} ${pluralWord(
        library.readers.length,
        "reader",
        "readers"
      )}.`
    );
  }

  function handleReadersSort(key: ReaderSortKey) {
    if (readerSortKey === key) {
      setReaderSortDesc((prev) => !prev);
    } else {
      setReaderSortKey(key);
      setReaderSortDesc(false);
    }
  }

  function openAddReader() {
    setDialog({
      type: "readerForm",
      mode: "add",
      initial: {
        code: "",
        surname: "",
        name: "",
        bookIsbn: "",
        dateBorrowed: "",
        returnDate: "",
      },
      error: "",
    });
  }

  function openEditReader() {
    const reader = libraryReaderByCode(library, selectedReaderCode);
    if (!reader) return;
    setDialog({
      type: "readerForm",
      mode: "edit",
      initial: {
        code: reader.code,
        surname: reader.surname,
        name: reader.name,
        bookIsbn: reader.loan.bookIsbn,
        dateBorrowed: formDate(reader.loan.borrowed),
        returnDate: formDate(reader.loan.returned),
      },
      error: "",
    });
  }

  function handleSubmitReader(mode: "add" | "edit", values: ReaderFormValues) {
    const setFormErr = (error: string) =>
      setDialog({ type: "readerForm", mode, initial: values, error });

    if (utf8ByteLength(values.code) >= READER_CODE_CAPACITY) {
      return setFormErr("The reader code is too long.");
    }
    if (utf8ByteLength(values.surname) >= READER_SURNAME_CAPACITY) {
      return setFormErr("The reader surname is too long.");
    }
    if (utf8ByteLength(values.name) >= READER_NAME_CAPACITY) {
      return setFormErr("The reader name is too long.");
    }
    if (utf8ByteLength(values.bookIsbn) >= BOOK_ISBN_CAPACITY) {
      return setFormErr("The ISBN is too long.");
    }

    let borrowed = { ...EMPTY_DATE };
    let returned = { ...EMPTY_DATE };

    if (values.bookIsbn.length > 0) {
      const parsedBorrowed = parseDate(values.dateBorrowed);
      if (!parsedBorrowed.ok) {
        return setFormErr("The date borrowed is not a valid date.");
      }
      const parsedReturn = parseDate(values.returnDate);
      if (!parsedReturn.ok) {
        return setFormErr("The return date is not a valid date.");
      }
      borrowed = parsedBorrowed.date;
      returned = parsedReturn.date;
    }

    const record: Reader = {
      code: values.code,
      surname: values.surname,
      name: values.name,
      loan: {
        bookIsbn: values.bookIsbn,
        borrowed,
        returned,
      },
    };

    const result =
      mode === "add"
        ? libraryAddReader(library, record)
        : libraryEditReader(library, record);

    if (!result.ok) {
      return setFormErr(result.error);
    }

    setSelectedReaderCode(record.code);
    setDialog({ type: "none" });
    applyMutation(result.library);
  }

  function openDeleteReader(shown: boolean) {
    if (!shown && !selectedReaderCode) return;
    if (shown && shownReaders.length === 0) return;

    let question = "";
    if (shown) {
      question = `Delete ${shownReaders.length} shown ${pluralWord(
        shownReaders.length,
        "reader",
        "readers"
      )}?`;
    } else {
      const reader = libraryReaderByCode(library, selectedReaderCode);
      if (reader && reader.loan.bookIsbn.length > 0) {
        question = `Delete reader ${selectedReaderCode} and release their book?`;
      } else {
        question = `Delete reader ${selectedReaderCode}?`;
      }
    }

    setDialog({
      type: "confirmDelete",
      pane: "readers",
      shown,
      targetKey: selectedReaderCode,
      question,
    });
  }

  function openDeleteReadersBy(key: ReaderDeleteKey) {
    setDialog({
      type: "deleteByReaders",
      key,
      initialValue: key === "code" ? selectedReaderCode : "",
    });
  }

  function handleConfirmDelete(pane: "books" | "readers", shown: boolean, targetKey: string) {
    setDialog({ type: "none" });
    if (pane === "books") {
      if (shown) {
        const res = libraryDeleteShownBooks(library, appliedBookFilter);
        if (!res.ok) return setStatus(false, res.error);
        applyMutation(
          res.library,
          `Deleted ${res.deleted} shown ${pluralWord(res.deleted, "book", "books")}.`
        );
      } else {
        const res = libraryDeleteBook(library, targetKey);
        if (!res.ok) return setStatus(false, res.error);
        applyMutation(res.library);
      }
    } else {
      if (shown) {
        const res = libraryDeleteShownReaders(library, appliedReaderFilter);
        applyMutation(
          res.library,
          `Deleted ${res.deleted} shown ${pluralWord(res.deleted, "reader", "readers")}.`
        );
      } else {
        const res = libraryDeleteReader(library, targetKey);
        if (!res.ok) return setStatus(false, res.error);
        applyMutation(res.library);
      }
    }
  }

  function handleConfirmDeleteByBooks(
    key: BookDeleteKey,
    text: string,
    boundA: string,
    boundB: string
  ) {
    setDialog({ type: "none" });
    let range = { from: null as number | null, to: null as number | null };
    if (key === "year" || key === "price") {
      const parsed = parseNumberBounds(boundA, boundB, key);
      if (!parsed.ok) return setStatus(false, parsed.error);
      range = parsed.range;
    }
    const res = libraryDeleteBooksBy(library, key, text, range);
    if (!res.ok) return setStatus(false, res.error);
    applyMutation(
      res.library,
      `Deleted ${res.deleted} ${pluralWord(res.deleted, "book", "books")}.`
    );
  }

  function handleConfirmDeleteByReaders(
    key: ReaderDeleteKey,
    text: string,
    boundA: string,
    boundB: string
  ) {
    setDialog({ type: "none" });
    let range = { from: { ...EMPTY_DATE }, to: { ...EMPTY_DATE } };
    if (key === "borrowed") {
      const parsed = parseDateBounds(boundA, boundB);
      if (!parsed.ok) return setStatus(false, parsed.error);
      range = parsed.range;
    }
    const res = libraryDeleteReadersBy(library, key, text, range);
    if (!res.ok) return setStatus(false, res.error);
    applyMutation(
      res.library,
      `Deleted ${res.deleted} ${pluralWord(res.deleted, "reader", "readers")}.`
    );
  }

  function handleExportBins() {
    const booksBytes = encodeBooksBin(library.books);
    const readersBytes = encodeReadersBin(library.readers);
    downloadBinaryFile("books.bin", booksBytes);
    setTimeout(() => downloadBinaryFile("readers.bin", readersBytes), 120);
    setStatus(true, "Exported books.bin and readers.bin (C++ Project-1 binary format).");
  }

  async function handleImportBins(booksFile: File, readersFile: File): Promise<string | null> {
    try {
      const [booksBuf, readersBuf] = await Promise.all([
        booksFile.arrayBuffer(),
        readersFile.arrayBuffer(),
      ]);
      const decoded = decodeLibraryBins(
        new Uint8Array(booksBuf),
        new Uint8Array(readersBuf),
        booksFile.name,
        readersFile.name
      );
      if (!decoded.ok) {
        return decoded.error;
      }
      resetFilters();
      setLibrary(decoded.library);
      setUnsaved(true);
      setDialog({ type: "none" });
      setStatus(
        true,
        `${formatCountStatus("Imported", decoded.library)} Press Save to store in browser.`
      );
      return null;
    } catch {
      return "Could not read selected binary files.";
    }
  }

  const isBooksFiltered =
    appliedBookFilter.title.length > 0 ||
    appliedBookFilter.years.from !== null ||
    appliedBookFilter.years.to !== null ||
    appliedBookFilter.prices.from !== null ||
    appliedBookFilter.prices.to !== null;

  const isReadersFiltered =
    appliedReaderFilter.surname.length > 0 ||
    appliedReaderFilter.name.length > 0 ||
    appliedReaderFilter.dates.from.year !== 0 ||
    appliedReaderFilter.dates.to.year !== 0;

  return (
    <div className="min-h-screen lg:h-screen w-full flex flex-col lg:overflow-hidden bg-slate-50 dark:bg-slate-950">
      <TopCommandBar
        datasetId={datasetId}
        unsaved={unsaved}
        theme={theme}
        locale={locale}
        booksShownCount={shownBooks.length}
        readersShownCount={shownReaders.length}
        hasBookSelection={selectedBookIsbn.length > 0}
        hasReaderSelection={selectedReaderCode.length > 0}
        bookSortKey={bookSortKey}
        bookSortDesc={bookSortDesc}
        readerSortKey={readerSortKey}
        readerSortDesc={readerSortDesc}
        onSave={handleSave}
        onSwitchDataset={(target) => {
          if (target === datasetId) return;
          executeOrGuard(
            { type: "switchDataset", target },
            locale === "ru"
              ? `Сохранить изменения в наборе «${DEMO_STRINGS.ru.datasets[datasetId].label}» перед переключением?`
              : `Save changes to ${DATASET_LABELS[datasetId]} before switching datasets?`
          );
        }}
        onResetDataset={() =>
          executeOrGuard(
            { type: "resetDataset" },
            locale === "ru"
              ? `Сохранить изменения перед сбросом набора «${DEMO_STRINGS.ru.datasets[datasetId].label}» к исходным .bin?`
              : `Save changes before resetting ${DATASET_LABELS[datasetId]} to the original .bin files?`
          )
        }
        onOpenImportBin={() =>
          executeOrGuard(
            { type: "importBin" },
            locale === "ru"
              ? "Сохранить изменения перед импортом внешних файлов .bin?"
              : "Save changes before importing external .bin files?"
          )
        }
        onExportBin={handleExportBins}
        onToggleTheme={toggleTheme}
        onToggleLocale={toggleLocale}
        onBooksShowAll={handleBooksShowAll}
        onBooksAdd={openAddBook}
        onBooksEdit={openEditBook}
        onBooksDelete={() => openDeleteBook(false)}
        onBooksDeleteShown={() => openDeleteBook(true)}
        onBooksDeleteBy={openDeleteBooksBy}
        onBooksSort={handleBooksSort}
        onReadersShowAll={handleReadersShowAll}
        onReadersAdd={openAddReader}
        onReadersEdit={openEditReader}
        onReadersDelete={() => openDeleteReader(false)}
        onReadersDeleteShown={() => openDeleteReader(true)}
        onReadersDeleteBy={openDeleteReadersBy}
        onReadersSort={handleReadersSort}
      />

      <main className="flex-1 min-h-0 p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-2 gap-4 lg:overflow-hidden">
        <BooksPane
          books={shownBooks}
          totalCount={library.books.length}
          loading={loading}
          datasetLabel={
            locale === "ru"
              ? DEMO_STRINGS.ru.datasets[datasetId].label
              : DATASET_LABELS[datasetId]
          }
          locale={locale}
          borrowedIsbnToHolder={borrowedIsbnToHolder}
          selectedIsbn={selectedBookIsbn}
          filterKind={bookFilterKind}
          query={bookQuery}
          boundA={bookBoundA}
          boundB={bookBoundB}
          isFiltered={isBooksFiltered}
          sortKey={bookSortKey}
          sortDesc={bookSortDesc}
          onSelect={setSelectedBookIsbn}
          onFilterKindChange={(kind) => {
            setBookFilterKind(kind);
            evaluateBookFilter(kind, bookQuery, bookBoundA, bookBoundB);
          }}
          onQueryChange={(val) => {
            setBookQuery(val);
            evaluateBookFilter(bookFilterKind, val, bookBoundA, bookBoundB);
          }}
          onBoundAChange={(val) => {
            setBookBoundA(val);
            evaluateBookFilter(bookFilterKind, bookQuery, val, bookBoundB);
          }}
          onBoundBChange={(val) => {
            setBookBoundB(val);
            evaluateBookFilter(bookFilterKind, bookQuery, bookBoundA, val);
          }}
          onShowAll={handleBooksShowAll}
          onSort={handleBooksSort}
          onAdd={openAddBook}
          onEdit={openEditBook}
          onDelete={() => openDeleteBook(false)}
          onDeleteShown={() => openDeleteBook(true)}
          onDeleteBy={openDeleteBooksBy}
        />

        <ReadersPane
          readers={shownReaders}
          totalCount={library.readers.length}
          activeLoanCount={stats.borrowedCount}
          loading={loading}
          locale={locale}
          isbnToTitle={isbnToTitle}
          selectedCode={selectedReaderCode}
          filterKind={readerFilterKind}
          query={readerQuery}
          boundA={readerBoundA}
          boundB={readerBoundB}
          isFiltered={isReadersFiltered}
          sortKey={readerSortKey}
          sortDesc={readerSortDesc}
          onSelect={setSelectedReaderCode}
          onFilterKindChange={(kind) => {
            setReaderFilterKind(kind);
            evaluateReaderFilter(kind, readerQuery, readerBoundA, readerBoundB);
          }}
          onQueryChange={(val) => {
            setReaderQuery(val);
            evaluateReaderFilter(readerFilterKind, val, readerBoundA, readerBoundB);
          }}
          onBoundAChange={(val) => {
            setReaderBoundA(val);
            evaluateReaderFilter(readerFilterKind, readerQuery, val, readerBoundB);
          }}
          onBoundBChange={(val) => {
            setReaderBoundB(val);
            evaluateReaderFilter(readerFilterKind, readerQuery, readerBoundA, val);
          }}
          onShowAll={handleReadersShowAll}
          onSort={handleReadersSort}
          onAdd={openAddReader}
          onEdit={openEditReader}
          onDelete={() => openDeleteReader(false)}
          onDeleteShown={() => openDeleteReader(true)}
          onDeleteBy={openDeleteReadersBy}
        />
      </main>

      <StatsStatusBar
        bookCount={library.books.length}
        stats={stats}
        unsaved={unsaved}
        statusOk={statusOk}
        statusText={statusText}
        locale={locale}
      />

      <LibraryDialogs
        dialog={dialog}
        library={library}
        availableBooksForLoan={availableBooksForLoan}
        locale={locale}
        onClose={() => setDialog({ type: "none" })}
        onSubmitBook={handleSubmitBook}
        onSubmitReader={handleSubmitReader}
        onConfirmDelete={handleConfirmDelete}
        onConfirmDeleteByBooks={handleConfirmDeleteByBooks}
        onConfirmDeleteByReaders={handleConfirmDeleteByReaders}
        onUnsavedChoice={handleUnsavedChoice}
        onImportBins={handleImportBins}
      />
    </div>
  );
}
