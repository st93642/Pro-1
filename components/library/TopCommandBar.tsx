"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  ChevronDown,
  Download,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Upload,
} from "lucide-react";
import {
  BookDeleteKey,
  BookSortKey,
  DatasetId,
  ReaderDeleteKey,
  ReaderSortKey,
} from "@/lib/library/types";

export interface TopCommandBarProps {
  datasetId: DatasetId;
  unsaved: boolean;
  theme: "light" | "dark";
  booksShownCount: number;
  readersShownCount: number;
  hasBookSelection: boolean;
  hasReaderSelection: boolean;
  bookSortKey: BookSortKey;
  bookSortDesc: boolean;
  readerSortKey: ReaderSortKey;
  readerSortDesc: boolean;
  onSave: () => void;
  onSwitchDataset: (id: DatasetId) => void;
  onResetDataset: () => void;
  onOpenImportBin: () => void;
  onExportBin: () => void;
  onToggleTheme: () => void;
  onBooksShowAll: () => void;
  onBooksAdd: () => void;
  onBooksEdit: () => void;
  onBooksDelete: () => void;
  onBooksDeleteShown: () => void;
  onBooksDeleteBy: (key: BookDeleteKey) => void;
  onBooksSort: (key: BookSortKey) => void;
  onReadersShowAll: () => void;
  onReadersAdd: () => void;
  onReadersEdit: () => void;
  onReadersDelete: () => void;
  onReadersDeleteShown: () => void;
  onReadersDeleteBy: (key: ReaderDeleteKey) => void;
  onReadersSort: (key: ReaderSortKey) => void;
}

type MenuId = "file" | "books" | "readers" | "dataset" | null;

const BOOK_DELETE_ITEMS: { key: BookDeleteKey; label: string }[] = [
  { key: "isbn", label: "By ISBN" },
  { key: "title", label: "By title" },
  { key: "year", label: "By year range" },
  { key: "price", label: "By price range" },
];

const READER_DELETE_ITEMS: { key: ReaderDeleteKey; label: string }[] = [
  { key: "code", label: "By code" },
  { key: "surname", label: "By surname" },
  { key: "name", label: "By name" },
  { key: "borrowed", label: "By borrowed range" },
];

const BOOK_SORT_ITEMS: { key: BookSortKey; label: string }[] = [
  { key: "title", label: "Title" },
  { key: "year", label: "Year" },
  { key: "price", label: "Price" },
];

const READER_SORT_ITEMS: { key: ReaderSortKey; label: string }[] = [
  { key: "surname", label: "Surname" },
  { key: "name", label: "Name" },
  { key: "borrowed", label: "Borrowed" },
];

const DATASET_ITEMS: { id: DatasetId; label: string; detail: string }[] = [
  { id: "demo", label: "Demo", detail: "5 books · 3 readers" },
  { id: "large", label: "Large", detail: "990 books · 120 readers" },
  { id: "empty", label: "Empty", detail: "0 records" },
];

export default function TopCommandBar(props: TopCommandBarProps) {
  const [openMenu, setOpenMenu] = useState<MenuId>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function runAndClose(action: () => void) {
    setOpenMenu(null);
    action();
  }

  const menuButtonClass = (active: boolean) =>
    `inline-flex items-center gap-1 px-2.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
      active
        ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/70"
    }`;

  const itemClass =
    "w-full flex items-center justify-between gap-4 px-3 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-950 disabled:opacity-40 disabled:pointer-events-none dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white transition-colors";

  return (
    <header className="min-h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-6 py-2 lg:py-0 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-3 gap-y-2 lg:gap-6">
      {/* Zone 1: Brand wordmark + back to C++ presentation */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Презентация</span>
        </Link>
        <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
        <span
          className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Library Manager
        </span>
      </div>

      {/* Zone 2: Desktop menu triggers */}
      <nav ref={navRef} aria-label="Workspace menus" className="order-3 lg:order-2 w-full lg:w-auto flex flex-wrap items-center gap-1 sm:gap-1.5 border-t border-slate-100 dark:border-slate-800 pt-1.5 lg:border-t-0 lg:pt-0">
        {/* File menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "file" ? null : "file")}
            aria-expanded={openMenu === "file"}
            className={menuButtonClass(openMenu === "file")}
          >
            <span>File</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {openMenu === "file" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                role="menu"
                className="absolute left-0 mt-1.5 w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  disabled={!props.unsaved}
                  onClick={() => runAndClose(props.onSave)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2">
                    <Save className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    Save to browser
                  </span>
                  <span className="text-xs font-mono text-slate-400">Ctrl+S</span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onOpenImportBin)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2">
                    <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    Import .bin files...
                  </span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onExportBin)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2">
                    <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    Export .bin files
                  </span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onResetDataset)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                    Reset to original .bin
                  </span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onToggleTheme)}
                  className={itemClass}
                >
                  <span className="inline-flex items-center gap-2">
                    {props.theme === "dark" ? (
                      <Sun className="w-4 h-4 text-slate-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-slate-500" />
                    )}
                    {props.theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  </span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Books menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "books" ? null : "books")}
            aria-expanded={openMenu === "books"}
            className={menuButtonClass(openMenu === "books")}
          >
            <span>Books</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {openMenu === "books" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                role="menu"
                className="absolute left-0 mt-1.5 w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onBooksShowAll)}
                  className={itemClass}
                >
                  Show all
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onBooksAdd)}
                  className={itemClass}
                >
                  Add
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!props.hasBookSelection}
                  onClick={() => runAndClose(props.onBooksEdit)}
                  className={itemClass}
                >
                  Edit selected
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!props.hasBookSelection}
                  onClick={() => runAndClose(props.onBooksDelete)}
                  className={itemClass}
                >
                  Delete selected
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={props.booksShownCount === 0}
                  onClick={() => runAndClose(props.onBooksDeleteShown)}
                  className={itemClass}
                >
                  <span>Delete shown ({props.booksShownCount})</span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <div className="px-3 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Delete by
                </div>
                {BOOK_DELETE_ITEMS.map((entry) => (
                  <button
                    key={entry.key}
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(() => props.onBooksDeleteBy(entry.key))}
                    className={`${itemClass} pl-5`}
                  >
                    {entry.label}
                  </button>
                ))}
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <div className="px-3 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Sort
                </div>
                {BOOK_SORT_ITEMS.map((entry) => {
                  const active = props.bookSortKey === entry.key;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      role="menuitem"
                      onClick={() => runAndClose(() => props.onBooksSort(entry.key))}
                      className={`${itemClass} pl-5`}
                    >
                      <span>{entry.label}</span>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                          {props.bookSortDesc ? (
                            <ArrowDown className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUp className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Readers menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "readers" ? null : "readers")}
            aria-expanded={openMenu === "readers"}
            className={menuButtonClass(openMenu === "readers")}
          >
            <span>Readers</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {openMenu === "readers" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                role="menu"
                className="absolute left-0 mt-1.5 w-60 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-lg z-40"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onReadersShowAll)}
                  className={itemClass}
                >
                  Show all
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => runAndClose(props.onReadersAdd)}
                  className={itemClass}
                >
                  Add
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!props.hasReaderSelection}
                  onClick={() => runAndClose(props.onReadersEdit)}
                  className={itemClass}
                >
                  Edit selected
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!props.hasReaderSelection}
                  onClick={() => runAndClose(props.onReadersDelete)}
                  className={itemClass}
                >
                  Delete selected
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={props.readersShownCount === 0}
                  onClick={() => runAndClose(props.onReadersDeleteShown)}
                  className={itemClass}
                >
                  <span>Delete shown ({props.readersShownCount})</span>
                </button>
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <div className="px-3 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Delete by
                </div>
                {READER_DELETE_ITEMS.map((entry) => (
                  <button
                    key={entry.key}
                    type="button"
                    role="menuitem"
                    onClick={() => runAndClose(() => props.onReadersDeleteBy(entry.key))}
                    className={`${itemClass} pl-5`}
                  >
                    {entry.label}
                  </button>
                ))}
                <div className="my-1 border-t border-slate-200 dark:border-slate-800" />
                <div className="px-3 py-1 text-xs font-medium text-slate-400 dark:text-slate-500">
                  Sort
                </div>
                {READER_SORT_ITEMS.map((entry) => {
                  const active = props.readerSortKey === entry.key;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      role="menuitem"
                      onClick={() => runAndClose(() => props.onReadersSort(entry.key))}
                      className={`${itemClass} pl-5`}
                    >
                      <span>{entry.label}</span>
                      {active && (
                        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400">
                          {props.readerSortDesc ? (
                            <ArrowDown className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowUp className="w-3.5 h-3.5" />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dataset menu */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === "dataset" ? null : "dataset")}
            aria-expanded={openMenu === "dataset"}
            className={menuButtonClass(openMenu === "dataset")}
          >
            <span>Dataset</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
          </button>
          <AnimatePresence>
            {openMenu === "dataset" && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                role="menu"
                className="absolute right-0 sm:left-0 sm:right-auto mt-1.5 w-64 max-w-[calc(100vw-1.5rem)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1.5 shadow-lg z-40"
              >
                {DATASET_ITEMS.map((item) => {
                  const active = props.datasetId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      onClick={() => runAndClose(() => props.onSwitchDataset(item.id))}
                      className={itemClass}
                    >
                      <span className="flex flex-col">
                        <span className="font-medium">{item.label}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {item.detail}
                        </span>
                      </span>
                      {active && <Check className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />}
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="order-2 lg:order-3 flex items-center shrink-0">
        <button
          type="button"
          onClick={props.onSave}
          disabled={!props.unsaved}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
            props.unsaved
              ? "bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 cursor-pointer"
              : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-default"
          }`}
        >
          <Save className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{props.unsaved ? "Save changes" : "Saved"}</span>
        </button>
      </div>
    </header>
  );
}
