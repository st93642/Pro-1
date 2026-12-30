"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  Book,
  BookDeleteKey,
  BookFilterKind,
  BookSortKey,
} from "@/lib/library/types";
import { formatPrice } from "@/lib/library/textUtils";
import { DEMO_STRINGS, DemoLocale } from "@/lib/library/i18n";

const ROW_HEIGHT = 38;
const OVERSCAN = 10;

export interface BooksPaneProps {
  locale: DemoLocale;
  books: Book[];
  totalCount: number;
  loading: boolean;
  datasetLabel: string;
  borrowedIsbnToHolder: Map<string, string>;
  selectedIsbn: string;
  filterKind: BookFilterKind;
  query: string;
  boundA: string;
  boundB: string;
  isFiltered: boolean;
  sortKey: BookSortKey;
  sortDesc: boolean;
  onSelect: (isbn: string) => void;
  onFilterKindChange: (kind: BookFilterKind) => void;
  onQueryChange: (value: string) => void;
  onBoundAChange: (value: string) => void;
  onBoundBChange: (value: string) => void;
  onShowAll: () => void;
  onSort: (key: BookSortKey) => void;
  onAdd: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onDeleteShown: () => void;
  onDeleteBy: (key: BookDeleteKey) => void;
}

const DELETE_BY_KEYS: BookDeleteKey[] = ["isbn", "title", "year", "price"];

export default function BooksPane(props: BooksPaneProps) {
  const t = DEMO_STRINGS[props.locale];
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const [deleteMenuOpen, setDeleteMenuOpen] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const updateSize = () => setViewportHeight(el.clientHeight || 480);
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDeleteMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isRange = props.filterKind === "year" || props.filterKind === "price";
  const hasFilterInput = isRange
    ? props.boundA.length > 0 || props.boundB.length > 0
    : props.query.length > 0;

  const totalHeight = props.books.length * ROW_HEIGHT;
  const maxScrollTop = Math.max(0, totalHeight - viewportHeight);
  const effectiveScrollTop = Math.min(scrollTop, maxScrollTop);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollTop > maxScrollTop) {
      el.scrollTop = maxScrollTop;
      setScrollTop(maxScrollTop);
    }
  }, [maxScrollTop]);

  const startIndex = Math.max(0, Math.floor(effectiveScrollTop / ROW_HEIGHT) - OVERSCAN);
  const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN * 2;
  const endIndex = Math.min(props.books.length, startIndex + visibleCount);
  const visibleRows = props.books.slice(startIndex, endIndex);
  const topSpacer = startIndex * ROW_HEIGHT;
  const bottomSpacer = Math.max(0, (props.books.length - endIndex) * ROW_HEIGHT);

  function renderSortIcon(key: BookSortKey) {
    if (props.sortKey !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-35" aria-hidden="true" />;
    }
    return props.sortDesc ? (
      <ArrowDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
    ) : (
      <ArrowUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
    );
  }

  function ensureRowVisible(rowIndex: number) {
    const el = scrollRef.current;
    if (!el) return;
    const headerH = 36;
    const rowTop = rowIndex * ROW_HEIGHT;
    const rowBottom = rowTop + ROW_HEIGHT;
    const viewTop = el.scrollTop;
    const viewBottom = el.scrollTop + Math.max(ROW_HEIGHT, el.clientHeight - headerH);
    if (rowTop < viewTop) {
      el.scrollTop = rowTop;
      setScrollTop(rowTop);
    } else if (rowBottom > viewBottom) {
      const nextTop = Math.max(0, rowBottom - (el.clientHeight - headerH));
      el.scrollTop = nextTop;
      setScrollTop(nextTop);
    }
  }

  function handleTableKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (props.books.length === 0) return;
    const currentIndex = props.books.findIndex((b) => b.isbn === props.selectedIsbn);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = Math.min(props.books.length - 1, currentIndex + 1);
      props.onSelect(props.books[next].isbn);
      ensureRowVisible(next);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = Math.max(0, currentIndex <= 0 ? 0 : currentIndex - 1);
      props.onSelect(props.books[prev].isbn);
      ensureRowVisible(prev);
    } else if (e.key === "Enter" && currentIndex !== -1) {
      e.preventDefault();
      props.onEdit();
    }
  }

  return (
    <section
      aria-label={t.booksPane.heading}
      className="flex flex-col min-h-0 h-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
    >
      {/* Pane header */}
      <div className="shrink-0 px-4 pt-3.5 pb-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-4">
          <h2
            className="text-base font-semibold text-slate-900 dark:text-slate-50 tracking-tight"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t.booksPane.heading}
          </h2>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
            <span>{t.booksPane.showingOf(props.books.length, props.totalCount)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{props.datasetLabel}</span>
          </div>
        </div>

        {/* Action toolbar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={props.onAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.add}</span>
          </button>

          <button
            type="button"
            onClick={props.onEdit}
            disabled={!props.selectedIsbn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.edit}</span>
          </button>

          <button
            type="button"
            onClick={props.onDelete}
            disabled={!props.selectedIsbn}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-950/50 dark:hover:text-red-300 dark:hover:border-red-900 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.common.delete}</span>
          </button>

          <button
            type="button"
            onClick={props.onDeleteShown}
            disabled={props.books.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-red-50 hover:text-red-700 hover:border-red-200 dark:hover:bg-red-950/50 dark:hover:text-red-300 dark:hover:border-red-900 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 font-mono tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <span className="font-sans">{t.common.shown}</span>
            <span>({props.books.length})</span>
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setDeleteMenuOpen((prev) => !prev)}
              aria-expanded={deleteMenuOpen}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <span>{t.common.deleteBy}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
            </button>
            {deleteMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 mt-1 w-48 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-1 shadow-lg z-30"
              >
                {DELETE_BY_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDeleteMenuOpen(false);
                      props.onDeleteBy(key);
                    }}
                    className="w-full px-3 py-1.5 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    {t.bookDeleteBy[key]}
                  </button>
                ))}
              </div>
            )}
          </div>

          {(props.isFiltered || hasFilterInput) && (
            <button
              type="button"
              onClick={props.onShowAll}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.common.showAll}
            </button>
          )}
        </div>

        {/* Live filter row */}
        <div className="flex items-center gap-2">
          <select
            aria-label={t.booksPane.heading}
            value={props.filterKind}
            onChange={(e) => props.onFilterKindChange(e.target.value as BookFilterKind)}
            className="h-8 w-28 shrink-0 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-2 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="title">{t.booksPane.filterByTitle}</option>
            <option value="year">{t.booksPane.filterByYear}</option>
            <option value="price">{t.booksPane.filterByPrice}</option>
          </select>

          {isRange ? (
            <div className="flex-1 grid grid-cols-2 gap-2 min-w-0">
              <input
                type="text"
                value={props.boundA}
                onChange={(e) => props.onBoundAChange(e.target.value)}
                placeholder={
                  props.filterKind === "year"
                    ? t.booksPane.placeholderYearFrom
                    : t.booksPane.placeholderPriceFrom
                }
                aria-label={
                  props.filterKind === "year"
                    ? t.booksPane.placeholderYearFrom
                    : t.booksPane.placeholderPriceFrom
                }
                className="h-8 w-full min-w-0 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <input
                type="text"
                value={props.boundB}
                onChange={(e) => props.onBoundBChange(e.target.value)}
                placeholder={
                  props.filterKind === "year"
                    ? t.booksPane.placeholderYearTo
                    : t.booksPane.placeholderPriceTo
                }
                aria-label={
                  props.filterKind === "year"
                    ? t.booksPane.placeholderYearTo
                    : t.booksPane.placeholderPriceTo
                }
                className="h-8 w-full min-w-0 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          ) : (
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={props.query}
                onChange={(e) => props.onQueryChange(e.target.value)}
                placeholder={t.booksPane.placeholderTitle}
                aria-label={t.booksPane.placeholderTitle}
                className="h-8 w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-8 pr-7 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {props.query.length > 0 && (
                <button
                  type="button"
                  onClick={() => props.onQueryChange("")}
                  aria-label={t.common.showAll}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="md:hidden px-3 py-1 text-[11px] text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
        {t.scrollHint}
      </p>

      {/* High-density scrollable table */}
      <div
        ref={scrollRef}
        tabIndex={0}
        onKeyDown={handleTableKeyDown}
        onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
        className="flex-1 min-h-0 overflow-auto focus:outline-none"
      >
        {props.loading ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="h-9 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800" />
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[38px] px-4 flex items-center gap-4 animate-pulse"
              >
                <div className="h-3 w-28 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 flex-1 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-10 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-16 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            ))}
          </div>
        ) : props.books.length === 0 ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {props.totalCount === 0
                ? t.booksPane.emptyCatalogTitle
                : t.booksPane.emptyFilterTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              {props.totalCount === 0
                ? t.booksPane.emptyCatalogBody
                : t.booksPane.emptyFilterBody}
            </p>
            {props.totalCount === 0 ? (
              <button
                type="button"
                onClick={props.onAdd}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.booksPane.addFirst}
              </button>
            ) : (
              <button
                type="button"
                onClick={props.onShowAll}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {t.booksPane.showAllBooks}
              </button>
            )}
          </div>
        ) : (
          <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
            <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <tr className="h-9">
                <th className="px-3 w-[132px] font-medium whitespace-nowrap">
                  {t.booksPane.colIsbn}
                </th>
                <th className="px-3 font-medium whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => props.onSort("title")}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>{t.booksPane.colTitle}</span>
                    {renderSortIcon("title")}
                  </button>
                </th>
                <th className="px-3 w-[70px] text-right font-medium whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => props.onSort("year")}
                    className="inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>{t.booksPane.colYear}</span>
                    {renderSortIcon("year")}
                  </button>
                </th>
                <th className="px-3 w-[106px] text-right font-medium whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => props.onSort("price")}
                    className="inline-flex items-center justify-end gap-1 ml-auto hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    <span>{t.booksPane.colPrice}</span>
                    {renderSortIcon("price")}
                  </button>
                </th>
                <th className="px-3 w-[144px] font-medium whitespace-nowrap">
                  {t.booksPane.colGenre}
                </th>
              </tr>
            </thead>
            <tbody style={{ height: totalHeight }}>
              {topSpacer > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={5} style={{ height: topSpacer, padding: 0 }} />
                </tr>
              )}
              {visibleRows.map((book) => {
                const selected = book.isbn === props.selectedIsbn;
                const holder = props.borrowedIsbnToHolder.get(book.isbn);
                return (
                  <tr
                    key={book.isbn}
                    onClick={() => props.onSelect(book.isbn)}
                    onDoubleClick={() => {
                      props.onSelect(book.isbn);
                      props.onEdit();
                    }}
                    title={holder ? t.common.currentlyBorrowedBy(holder) : undefined}
                    className={`h-[38px] border-b border-slate-100 dark:border-slate-800/70 cursor-pointer transition-colors ${
                      selected
                        ? "bg-blue-50 text-slate-950 dark:bg-blue-950/60 dark:text-white"
                        : "text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <td className="px-3 font-mono text-xs tabular-nums whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {book.isbn}
                    </td>
                    <td className="px-3 max-w-[220px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {book.title}
                        </span>
                        {holder && (
                          <span className="shrink-0 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                            {t.common.onLoan}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {book.year}
                    </td>
                    <td className="px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {formatPrice(book.priceCents)} EUR
                    </td>
                    <td className="px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap truncate max-w-[144px]">
                      {t.genres[book.genre] ?? t.unknownGenre}
                    </td>
                  </tr>
                );
              })}
              {bottomSpacer > 0 && (
                <tr aria-hidden="true">
                  <td colSpan={5} style={{ height: bottomSpacer, padding: 0 }} />
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
