"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Trash2,
  Users,
} from "lucide-react";

export type AlgorithmMode = "search" | "sort" | "delete";

interface AlgorithmLabProps {
  mode: AlgorithmMode;
  onInspectFunction: (fnName: string) => void;
}

// ---------- DEMO DATA (Exact books & readers from data_demo / DEFENCE_RU.md) ----------
interface SampleBook {
  idx: number;
  isbn: string;
  title: string;
  year: number;
  priceCents: number;
  holderCode: string | null;
}

const DEMO_BOOKS: SampleBook[] = [
  { idx: 0, isbn: "9781848941137", title: "Wolves of the Calla", year: 2006, priceCents: 4461, holderCode: "R01" },
  { idx: 1, isbn: "9781848941151", title: "Dark Tower", year: 2006, priceCents: 3872, holderCode: "R02" },
  { idx: 2, isbn: "9781530182954", title: "Blindsight", year: 2016, priceCents: 1932, holderCode: null },
  { idx: 3, isbn: "9781774819180", title: "Big Four", year: 2024, priceCents: 1427, holderCode: null },
  { idx: 4, isbn: "9781803414300", title: "Capitalist Realism", year: 2022, priceCents: 3305, holderCode: null },
];

interface SampleDate {
  year: number;
  month: number;
  day: number;
}

interface SampleReader {
  idx: number;
  code: string;
  surname: string;
  name: string;
  bookIsbn: string;
  borrowed: SampleDate;
  returned: SampleDate;
}

const DEMO_READERS: SampleReader[] = [
  {
    idx: 0,
    code: "R01",
    surname: "Ozols",
    name: "Janis",
    bookIsbn: "9781848941137",
    borrowed: { year: 2026, month: 11, day: 1 },
    returned: { year: 2026, month: 11, day: 15 },
  },
  {
    idx: 1,
    code: "R02",
    surname: "Kalnina",
    name: "Anna",
    bookIsbn: "9781848941151",
    borrowed: { year: 2026, month: 11, day: 5 },
    returned: { year: 2026, month: 11, day: 19 },
  },
  {
    idx: 2,
    code: "R03",
    surname: "Berzins",
    name: "Peteris",
    bookIsbn: "",
    borrowed: { year: 0, month: 0, day: 0 },
    returned: { year: 0, month: 0, day: 0 },
  },
];

function isEmptyDateVal(d: SampleDate): boolean {
  return d.year === 0 && d.month === 0 && d.day === 0;
}

function compareDateVal(a: SampleDate, b: SampleDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

function formatDateVal(d: SampleDate): string {
  if (isEmptyDateVal(d)) return "none";
  return `${String(d.day).padStart(2, "0")}.${String(d.month).padStart(2, "0")}.${d.year}`;
}

function parseCppDateInput(raw: string): {
  ok: boolean;
  empty: boolean;
  date: SampleDate;
  errorRu?: string;
} {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return { ok: true, empty: true, date: { year: 0, month: 0, day: 0 } };
  }
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (!m) {
    return {
      ok: false,
      empty: false,
      date: { year: 0, month: 0, day: 0 },
      errorRu: `parseDate("${trimmed}") отклонён: требуется формат DD.MM.YYYY`,
    };
  }
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (year < 1900 || year > 9999 || month < 1 || month > 12) {
    return {
      ok: false,
      empty: false,
      date: { year: 0, month: 0, day: 0 },
      errorRu: `isValidDate("${trimmed}") == false: год вне 1900..9999 или месяц вне 1..12`,
    };
  }
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const maxDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  if (day < 1 || day > maxDays) {
    return {
      ok: false,
      empty: false,
      date: { year: 0, month: 0, day: 0 },
      errorRu: `isValidDate("${trimmed}") == false: в месяце ${String(month).padStart(2, "0")}.${year} максимум ${maxDays} дн.`,
    };
  }
  return { ok: true, empty: false, date: { year, month, day } };
}

// ---------- MERGE SORT TRACE ENGINE ----------
interface SortItem {
  rowIdx: number;
  label: string;
  keyVal: number;
  keyDisplay: string;
}

interface MergeStepFrame {
  stepIndex: number;
  phase: "split" | "compare" | "done";
  rangeLeft: number;
  rangeMid: number;
  rangeRight: number;
  leftPtr: number | null;
  rightPtr: number | null;
  chosenSide: "left" | "right" | null;
  indexes: number[];
  scratch: number[];
  explanationRu: string;
  formulaStr: string;
}

function buildMergeSortTrace(items: SortItem[], descending: boolean): MergeStepFrame[] {
  const frames: MergeStepFrame[] = [];
  const indexes = items.map((it) => it.rowIdx);
  const scratch = [...indexes];

  const cmp = (rowA: number, rowB: number): number => {
    const a = items.find((i) => i.rowIdx === rowA)!.keyVal;
    const b = items.find((i) => i.rowIdx === rowB)!.keyVal;
    const diff = a - b;
    return descending ? -diff : diff;
  };

  frames.push({
    stepIndex: 0,
    phase: "split",
    rangeLeft: 0,
    rangeMid: Math.floor(indexes.length / 2),
    rangeRight: indexes.length,
    leftPtr: null,
    rightPtr: null,
    chosenSide: null,
    indexes: [...indexes],
    scratch: [...scratch],
    explanationRu:
      "Исходный индексный массив BookView.indexes = [0, 1, 2, 3]. Сами 148-байтные структуры Book в памяти не перемещаются.",
    formulaStr: "sortIndexes(indexes, 4, scratch, cmp)",
  });

  function sortRange(left: number, right: number) {
    if (right - left <= 1) return;
    const mid = left + Math.floor((right - left) / 2);
    sortRange(left, mid);
    sortRange(mid, right);

    // Copy to scratch[left..right)
    for (let i = left; i < right; i++) {
      scratch[i] = indexes[i];
    }

    let l = left;
    let r = mid;
    let out = left;

    while (l < mid && r < right) {
      const leftRow = scratch[l];
      const rightRow = scratch[r];
      const leftItem = items.find((i) => i.rowIdx === leftRow)!;
      const rightItem = items.find((i) => i.rowIdx === rightRow)!;
      const cmpRightLeft = cmp(rightRow, leftRow);
      const takeRight = cmpRightLeft < 0;

      if (takeRight) {
        indexes[out++] = scratch[r++];
      } else {
        indexes[out++] = scratch[l++];
      }

      const isTie = leftItem.keyVal === rightItem.keyVal;
      frames.push({
        stepIndex: frames.length,
        phase: "compare",
        rangeLeft: left,
        rangeMid: mid,
        rangeRight: right,
        leftPtr: l - (takeRight ? 0 : 1),
        rightPtr: r - (takeRight ? 1 : 0),
        chosenSide: takeRight ? "right" : "left",
        indexes: [...indexes],
        scratch: [...scratch],
        formulaStr: `compare(right=[${rightRow}:${rightItem.keyDisplay}], left=[${leftRow}:${leftItem.keyDisplay}]) = ${cmpRightLeft} ${
          takeRight ? "< 0 → берём ПРАВЫЙ" : ">= 0 → берём ЛЕВЫЙ"
        }`,
        explanationRu: isTie
          ? `РАВНЫЕ КЛЮЧИ (${leftItem.keyDisplay} == ${rightItem.keyDisplay})! Поскольку compare(right, left) == 0 (не меньше 0), mergeRuns гарантированно берёт ЛЕВЫЙ элемент [${leftRow}] раньше [${rightRow}]: устойчивость сохранена даже при ${
              descending ? "убывании" : "возрастании"
            }.`
          : takeRight
            ? `Правый элемент [${rightRow}] (${rightItem.keyDisplay}) строго идёт раньше левого [${leftRow}] (${leftItem.keyDisplay}): записываем индекс ${rightRow}.`
            : `Левый элемент [${leftRow}] (${leftItem.keyDisplay}) идёт раньше правого [${rightRow}] (${rightItem.keyDisplay}): записываем индекс ${leftRow}.`,
      });
    }

    while (l < mid) {
      indexes[out++] = scratch[l++];
    }
    while (r < right) {
      indexes[out++] = scratch[r++];
    }
  }

  sortRange(0, indexes.length);

  frames.push({
    stepIndex: frames.length,
    phase: "done",
    rangeLeft: 0,
    rangeMid: indexes.length,
    rangeRight: indexes.length,
    leftPtr: null,
    rightPtr: null,
    chosenSide: null,
    indexes: [...indexes],
    scratch: [...scratch],
    formulaStr: `Готово · indexes = [${indexes.join(", ")}]`,
    explanationRu:
      "Сортировка завершена за O(n log n) без единого выделения в куче и без копирования 148-байтных структур Book.",
  });

  return frames;
}

const SORT_PRESETS: Record<"years" | "prices", { labelRu: string; items: SortItem[] }> = {
  years: {
    labelRu: "Годы с дубликатами (пример защиты)",
    items: [
      { rowIdx: 0, label: "Book #0", keyVal: 2006, keyDisplay: "2006" },
      { rowIdx: 1, label: "Book #1", keyVal: 2006, keyDisplay: "2006" },
      { rowIdx: 2, label: "Book #2", keyVal: 2016, keyDisplay: "2016" },
      { rowIdx: 3, label: "Book #3", keyVal: 2024, keyDisplay: "2024" },
    ],
  },
  prices: {
    labelRu: "Цены EUR (4 книги)",
    items: [
      { rowIdx: 0, label: "44.61 €", keyVal: 4461, keyDisplay: "44.61" },
      { rowIdx: 1, label: "38.72 €", keyVal: 3872, keyDisplay: "38.72" },
      { rowIdx: 2, label: "19.32 €", keyVal: 1932, keyDisplay: "19.32" },
      { rowIdx: 3, label: "14.27 €", keyVal: 1427, keyDisplay: "14.27" },
    ],
  },
};

export default function AlgorithmLab({
  mode,
  onInspectFunction,
}: AlgorithmLabProps) {
  // ---- Search Lab state ----
  const [searchEntity, setSearchEntity] = useState<"books" | "readers">("books");
  const [titleQuery, setTitleQuery] = useState("A");
  const [minPrice, setMinPrice] = useState("0.00");
  const [maxPrice, setMaxPrice] = useState("40.00");
  const [readerSurnameQuery, setReaderSurnameQuery] = useState("");
  const [readerNameQuery, setReaderNameQuery] = useState("");
  const [dateFromStr, setDateFromStr] = useState("01.11.2026");
  const [dateToStr, setDateToStr] = useState("10.11.2026");

  // ---- Sort Lab state ----
  const [sortPreset, setSortPreset] = useState<"years" | "prices">("years");
  const [sortDesc, setSortDesc] = useState(true);
  const [sortStep, setSortStep] = useState(0);
  const [sortPlaying, setSortPlaying] = useState(false);

  // ---- Delete Lab state ----
  const [deleteTab, setDeleteTab] = useState<"single" | "compact" | "guard">("compact");
  const [compactStep, setCompactStep] = useState(0);

  const sortFrames = useMemo(
    () => buildMergeSortTrace(SORT_PRESETS[sortPreset].items, sortDesc),
    [sortPreset, sortDesc]
  );

  useEffect(() => {
    setSortStep(0);
    setSortPlaying(false);
  }, [sortPreset, sortDesc]);

  useEffect(() => {
    if (!sortPlaying) return;
    if (sortStep >= sortFrames.length - 1) {
      setSortPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSortStep((s) => Math.min(sortFrames.length - 1, s + 1));
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [sortPlaying, sortStep, sortFrames.length]);

  // =================== MODE 1: SEARCH & FILTER ===================
  if (mode === "search") {
    const parsePriceBound = (raw: string, fallback: number): { ok: boolean; value: number } => {
      const trimmed = raw.trim();
      if (trimmed === "") return { ok: true, value: fallback };
      if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return { ok: false, value: NaN };
      const cents = Math.round(Number(trimmed) * 100);
      return Number.isFinite(cents) ? { ok: true, value: cents } : { ok: false, value: NaN };
    };

    const parsedMin = parsePriceBound(minPrice, -2147483648);
    const parsedMax = parsePriceBound(maxPrice, 2147483647);
    const priceInputError = !parsedMin.ok
      ? "Нижняя граница не распознана parsePrice() (формат: 0.00)"
      : !parsedMax.ok
        ? "Верхняя граница не распознана parsePrice() (формат: 40.00)"
        : parsedMin.value > parsedMax.value
          ? "Нижняя граница больше верхней, поэтому parseBounds() отклоняет диапазон"
          : null;

    const minCents = parsedMin.ok ? parsedMin.value : -2147483648;
    const maxCents = parsedMax.ok ? parsedMax.value : 2147483647;
    const foldedQuery = titleQuery.trim().toLowerCase();

    const evaluated = DEMO_BOOKS.map((book) => {
      const titleOk =
        foldedQuery === "" || book.title.toLowerCase().includes(foldedQuery);
      const priceOk =
        !priceInputError &&
        book.priceCents >= minCents &&
        book.priceCents <= maxCents;
      return { book, titleOk, priceOk, match: titleOk && priceOk };
    });
    const matchedIndexes = evaluated.filter((e) => e.match).map((e) => e.book.idx);

    // Reader DateRange evaluation
    const parsedFrom = parseCppDateInput(dateFromStr);
    const parsedTo = parseCppDateInput(dateToStr);
    const hasDateConstraint = !parsedFrom.empty || !parsedTo.empty;
    const dateInputError = !parsedFrom.ok
      ? parsedFrom.errorRu ?? "Некорректная дата От"
      : !parsedTo.ok
        ? parsedTo.errorRu ?? "Некорректная дата До"
        : !parsedFrom.empty &&
            !parsedTo.empty &&
            compareDateVal(parsedFrom.date, parsedTo.date) > 0
          ? "Дата «От» позже даты «До», поэтому parseDates() отклоняет интервал"
          : null;

    const foldedSurname = readerSurnameQuery.trim().toLowerCase();
    const foldedName = readerNameQuery.trim().toLowerCase();
    const evaluatedReaders = DEMO_READERS.map((reader) => {
      const textOk =
        reader.surname.toLowerCase().includes(foldedSurname) &&
        reader.name.toLowerCase().includes(foldedName);
      const hasLoan = !isEmptyDateVal(reader.borrowed);
      let dateOk = true;
      let dateReasonRu = "Диапазон пуст (все проходят)";
      if (dateInputError) {
        dateOk = false;
        dateReasonRu = "Ошибка границ DateRange";
      } else if (hasDateConstraint) {
        if (!hasLoan) {
          dateOk = false;
          dateReasonRu = "loan.borrowed пустая (none), читатель исключён";
        } else if (
          !parsedFrom.empty &&
          compareDateVal(reader.borrowed, parsedFrom.date) < 0
        ) {
          dateOk = false;
          dateReasonRu = `${formatDateVal(reader.borrowed)} < От`;
        } else if (
          !parsedTo.empty &&
          compareDateVal(reader.borrowed, parsedTo.date) > 0
        ) {
          dateOk = false;
          dateReasonRu = `${formatDateVal(reader.borrowed)} > До`;
        } else {
          dateOk = true;
          dateReasonRu = `${formatDateVal(reader.borrowed)} ∈ DateRange`;
        }
      }
      return {
        reader,
        textOk,
        dateOk,
        hasLoan,
        dateReasonRu,
        match: textOk && dateOk,
      };
    });
    const matchedReaderIndexes = evaluatedReaders
      .filter((r) => r.match)
      .map((r) => r.reader.idx);

    return (
      <div className="space-y-4">
        {/* Entity Switcher: Books (Range) vs Readers (DateRange) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-[#111C33] p-0.5">
            <button
              type="button"
              onClick={() => setSearchEntity("books")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                searchEntity === "books"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Книги · filterBooks (books.bin)</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchEntity("readers")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                searchEntity === "readers"
                  ? "bg-sky-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Читатели · DateRange (readers.bin)</span>
            </button>
          </div>
          <span className="font-mono text-xs text-slate-400">
            Реальные записи из <span className="text-slate-200">Project-1/data_demo</span>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {searchEntity === "books" ? (
            /* Interactive linear scan & BookView simulator */
            <div className="lg:col-span-7 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-50 flex items-center gap-2">
                  <Search className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  <span>Интерактивная модель: filterBooks() + containsFolded()</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onInspectFunction("containsFolded")}
                  className="font-mono text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer"
                >
                  containsFolded() →
                </button>
              </div>

              {/* Live filter inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Title (containsFolded)</span>
                  <input
                    type="text"
                    value={titleQuery}
                    onChange={(e) => setTitleQuery(e.target.value)}
                    placeholder="Напр. THE"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Price от (пусто = INT32_MIN)</span>
                  <input
                    type="text"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Price до (пусто = INT32_MAX)</span>
                  <input
                    type="text"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="40.00"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
              </div>

              {/* Sentinel visualization or validation error */}
              {priceInputError ? (
                <div className="rounded-lg bg-rose-950/40 border border-rose-500/50 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span>{priceInputError}</span>
                </div>
              ) : (
                <div className="rounded-lg bg-[#0B1120] border border-slate-800 px-3.5 py-2.5 font-mono text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    BookFilter.prices = [
                    <span className="text-emerald-300">
                      {minPrice.trim() === "" ? "INT32_MIN" : minCents}
                    </span>
                    {" .. "}
                    <span className="text-emerald-300">
                      {maxPrice.trim() === "" ? "INT32_MAX" : maxCents}
                    </span>
                    ]
                  </span>
                  <span className="text-sky-300">
                    BookView.indexes = [{matchedIndexes.join(", ")}] (count={matchedIndexes.length})
                  </span>
                </div>
              )}

              {/* Row-by-row scan output */}
              <div className="space-y-1.5">
                {evaluated.map(({ book, titleOk, priceOk, match }) => (
                  <div
                    key={book.isbn}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-3 text-xs transition-colors ${
                      match
                        ? "bg-emerald-500/10 border-emerald-500/50 text-slate-100"
                        : "bg-slate-900/50 border-slate-800/80 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-slate-500 tabular-nums">[{book.idx}]</span>
                      <span className="font-medium truncate">{book.title}</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {(book.priceCents / 100).toFixed(2)} €
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <span className={titleOk ? "text-emerald-300" : "text-rose-400"}>
                        title:{titleOk ? "OK" : "×"}
                      </span>
                      <span className={priceOk ? "text-emerald-300" : "text-rose-400"}>
                        price:{priceOk ? "OK" : "×"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* Interactive Reader DateRange::contains simulator */
            <div className="lg:col-span-7 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-50 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  <span>Интерактивная модель: filterReaders() + DateRange::contains()</span>
                </h3>
                <button
                  type="button"
                  onClick={() => onInspectFunction("DateRange::contains")}
                  className="font-mono text-xs text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer"
                >
                  DateRange::contains() →
                </button>
              </div>

              {/* Quick Defence Presets */}
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-slate-400 mr-1">Пресеты:</span>
                <button
                  type="button"
                  onClick={() => {
                    setReaderSurnameQuery("");
                    setReaderNameQuery("");
                    setDateFromStr("01.11.2026");
                    setDateToStr("10.11.2026");
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  Ноябрь 2026 (R01, R02)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReaderSurnameQuery("");
                    setReaderNameQuery("");
                    setDateFromStr("01.11.2026");
                    setDateToStr("04.11.2026");
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  01.11-04.11 (только R01)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReaderSurnameQuery("");
                    setReaderNameQuery("");
                    setDateFromStr("");
                    setDateToStr("");
                  }}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
                >
                  Без дат (все 3, включая R03)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReaderSurnameQuery("");
                    setReaderNameQuery("");
                    setDateFromStr("15.11.2026");
                    setDateToStr("01.11.2026");
                  }}
                  className="px-2 py-1 rounded bg-rose-950/60 border border-rose-500/40 hover:bg-rose-900/60 text-rose-200 transition-colors cursor-pointer"
                >
                  Ошибка: От &gt; До
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReaderSurnameQuery("");
                    setReaderNameQuery("");
                    setDateFromStr("29.02.2026");
                    setDateToStr("");
                  }}
                  className="px-2 py-1 rounded bg-rose-950/60 border border-rose-500/40 hover:bg-rose-900/60 text-rose-200 transition-colors cursor-pointer"
                >
                  Ошибка: 29.02.2026
                </button>
              </div>

              {/* Reader filter inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Фамилия</span>
                  <input
                    type="text"
                    value={readerSurnameQuery}
                    onChange={(e) => setReaderSurnameQuery(e.target.value)}
                    placeholder="Напр. Ozols"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Имя</span>
                  <input
                    type="text"
                    value={readerNameQuery}
                    onChange={(e) => setReaderNameQuery(e.target.value)}
                    placeholder="Напр. Janis"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Выдана от (DD.MM.YYYY)</span>
                  <input
                    type="text"
                    value={dateFromStr}
                    onChange={(e) => setDateFromStr(e.target.value)}
                    placeholder="01.11.2026"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs text-slate-400">Выдана до (DD.MM.YYYY)</span>
                  <input
                    type="text"
                    value={dateToStr}
                    onChange={(e) => setDateToStr(e.target.value)}
                    placeholder="10.11.2026"
                    className="w-full rounded-md bg-[#0B1120] border border-slate-700 px-3 py-1.5 text-sm font-mono text-slate-100 focus:border-sky-400 focus:outline-none"
                  />
                </label>
              </div>

              {/* DateRange struct preview or validation error */}
              {dateInputError ? (
                <div className="rounded-lg bg-rose-950/40 border border-rose-500/50 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" aria-hidden="true" />
                  <span className="font-mono">{dateInputError}</span>
                </div>
              ) : (
                <div className="rounded-lg bg-[#0B1120] border border-slate-800 px-3.5 py-2.5 font-mono text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    DateRange = [
                    <span className="text-emerald-300">
                      {parsedFrom.empty ? "{0,0,0}" : dateFromStr.trim()}
                    </span>
                    {" .. "}
                    <span className="text-emerald-300">
                      {parsedTo.empty ? "{0,0,0}" : dateToStr.trim()}
                    </span>
                    ]
                  </span>
                  <span className="text-sky-300">
                    ReaderView.indexes = [{matchedReaderIndexes.join(", ")}] (count=
                    {matchedReaderIndexes.length})
                  </span>
                </div>
              )}

              {/* Row-by-row reader evaluation */}
              <div className="space-y-1.5">
                {evaluatedReaders.map(({ reader, textOk, dateOk, hasLoan, dateReasonRu, match }) => (
                  <div
                    key={reader.code}
                    className={`rounded-lg border px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors ${
                      match
                        ? "bg-emerald-500/10 border-emerald-500/50 text-slate-100"
                        : "bg-slate-900/50 border-slate-800/80 text-slate-400"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="font-mono text-slate-500 tabular-nums">[{reader.idx}]</span>
                      <span className="font-mono font-semibold text-sky-300">{reader.code}</span>
                      <span className="font-medium text-slate-100">
                        {reader.surname} {reader.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {hasLoan
                          ? `выдача ${formatDateVal(reader.borrowed)} → ${formatDateVal(reader.returned)}`
                          : "без активной выдачи (none)"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5 font-mono text-[11px] shrink-0">
                      <span className={textOk ? "text-emerald-300" : "text-rose-400"}>
                        fio:{textOk ? "OK" : "×"}
                      </span>
                      <span className={dateOk ? "text-emerald-300" : "text-rose-400"}>
                        {dateReasonRu}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right column: Why this approach? */}
          <div className="lg:col-span-5 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-50">
              Почему выбран именно такой поиск?
            </h3>

            <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
                <div className="text-xs font-semibold text-sky-300">
                  1. Линейный проход O(n) вместо хэш-таблиц и B-деревьев
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  При максимуме 1000 записей вся структура <span className="font-mono text-slate-100">Library</span> занимает ~276 КБ. Алгоритмы и представления работают с массивами фиксированного размера, а строки фильтров хранятся в std::string. По данным Massif, при загрузке кратковременно выделяются два файловых буфера, 8 192 и 4 096 байт. Последовательное чтение плотного массива удобно для кэша, не требует синхронизации вторичных индексов при правках/удалениях и естественно поддерживает поиск по подстроке и диапазонам.
                </p>
              </div>

              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
                <div className="text-xs font-semibold text-emerald-300">
                  2. Страж-границы INT32_MIN / INT32_MAX (почему 0.00 EUR работает)
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Если использовать «0» как признак пустой границы, нельзя было бы искать бесплатные книги ценой <span className="font-mono">0.00 EUR</span>. Страж-значения в <span className="font-mono">Range</span> делают проверку <span className="font-mono">Range::contains</span> единой для любых чисел без лишних флагов.
                </p>
              </div>

              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
                <div className="text-xs font-semibold text-amber-300">
                  3. ASCII-свёртка containsFolded и вложенная дата DateRange
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Функция <span className="font-mono">foldAscii</span> переводит <span className="font-mono">A..Z</span> в <span className="font-mono">a..z</span> напрямую, избегая UB от отрицательных <span className="font-mono">char</span> в <span className="font-mono">std::tolower</span>. Для читателей <span className="font-mono">DateRange::contains</span> сравнивает вложенное поле <span className="font-mono">Reader.loan.borrowed</span> через <span className="font-mono">compareDate</span>.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {["filterBooks", "filterReaders", "Range::contains", "DateRange::contains"].map(
                (fn) => (
                  <button
                    key={fn}
                    type="button"
                    onClick={() => onInspectFunction(fn)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-xs text-sky-300 transition-colors cursor-pointer"
                  >
                    <Code2 className="w-3 h-3" aria-hidden="true" />
                    <span>{fn}</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =================== MODE 2: STABLE MERGE SORT ===================
  if (mode === "sort") {
    const items = SORT_PRESETS[sortPreset].items;
    const frame = sortFrames[sortStep] ?? sortFrames[0];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive visualizer */}
          <div className="lg:col-span-8 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {(["years", "prices"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSortPreset(key)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      sortPreset === key
                        ? "bg-sky-500 text-slate-950"
                        : "bg-slate-800 text-slate-300 hover:text-white"
                    }`}
                  >
                    {SORT_PRESETS[key].labelRu}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSortDesc((d) => !d)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 hover:border-sky-400 transition-colors cursor-pointer"
              >
                {sortDesc ? (
                  <>
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>По убыванию (Desc)</span>
                  </>
                ) : (
                  <>
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>По возрастанию (Asc)</span>
                  </>
                )}
              </button>
            </div>

            {/* Array visualization: scratch[] vs indexes[] */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-amber-300">
                    scratch[] (копия участка [{frame.rangeLeft}..{frame.rangeRight - 1}])
                  </span>
                  <span className="font-mono text-slate-500">8 Б × index</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {frame.scratch.map((rowId, pos) => {
                    const it = items.find((i) => i.rowIdx === rowId)!;
                    const isLeft = pos === frame.leftPtr;
                    const isRight = pos === frame.rightPtr;
                    const inWindow = pos >= frame.rangeLeft && pos < frame.rangeRight;
                    return (
                      <div
                        key={`sc-${pos}`}
                        className={`rounded-lg border p-2.5 text-center transition-all ${
                          isLeft
                            ? "bg-sky-500/20 border-sky-400"
                            : isRight
                              ? "bg-amber-500/20 border-amber-400"
                              : inWindow
                                ? "bg-slate-900 border-slate-700"
                                : "bg-slate-900/40 border-slate-800 opacity-50"
                        }`}
                      >
                        <div className="font-mono text-[10px] text-slate-400">
                          {isLeft ? "LEFT" : isRight ? "RIGHT" : `pos ${pos}`}
                        </div>
                        <div className="font-mono text-sm font-bold text-slate-50 mt-0.5 tabular-nums">
                          {it.keyDisplay}
                        </div>
                        <div className="font-mono text-[11px] text-sky-300 mt-0.5">
                          row #{it.rowIdx}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-emerald-300">
                    BookView.indexes[] (результат)
                  </span>
                  <span className="font-mono text-slate-500">Book[] не тронут</span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {frame.indexes.map((rowId, pos) => {
                    const it = items.find((i) => i.rowIdx === rowId)!;
                    return (
                      <div
                        key={`idx-${pos}`}
                        className={`rounded-lg border p-2.5 text-center transition-all ${
                          frame.phase === "done"
                            ? "bg-emerald-500/15 border-emerald-400/70"
                            : "bg-slate-900 border-slate-700"
                        }`}
                      >
                        <div className="font-mono text-[10px] text-slate-400">
                          [{pos}]
                        </div>
                        <div className="font-mono text-sm font-bold text-slate-50 mt-0.5 tabular-nums">
                          {it.keyDisplay}
                        </div>
                        <div className="font-mono text-[11px] text-emerald-300 mt-0.5">
                          row #{it.rowIdx}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Formula + Explanation */}
            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 space-y-1.5">
              <div className="font-mono text-xs text-sky-300">{frame.formulaStr}</div>
              <p className="text-sm text-slate-200 leading-relaxed">{frame.explanationRu}</p>
            </div>

            {/* Playback controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSortPlaying(false);
                    setSortStep((s) => Math.max(0, s - 1));
                  }}
                  disabled={sortStep === 0}
                  className="p-2 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Шаг назад"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (sortStep >= sortFrames.length - 1) setSortStep(0);
                    setSortPlaying((p) => !p);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sky-500 text-slate-950 hover:bg-sky-400 text-xs font-semibold cursor-pointer"
                >
                  {sortPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Пауза</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Проиграть слияние</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortPlaying(false);
                    setSortStep((s) => Math.min(sortFrames.length - 1, s + 1));
                  }}
                  disabled={sortStep >= sortFrames.length - 1}
                  className="p-2 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                  aria-label="Шаг вперёд"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSortPlaying(false);
                    setSortStep(0);
                  }}
                  className="p-2 rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  aria-label="Сбросить"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                Шаг {sortStep + 1} из {sortFrames.length}
              </span>
            </div>
          </div>

          {/* Right: Rationale & Benchmarks */}
          <div className="lg:col-span-4 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
            <h3 className="text-base font-bold text-slate-50">
              Почему Merge Sort поверх индексов?
            </h3>

            <div className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
              <p>
                <strong className="text-slate-100">Гарантированное O(n log n):</strong> в отличие от QuickSort, нет деградации до O(n²) на уже отсортированных таблицах.
              </p>
              <p>
                <strong className="text-slate-100">Строгая устойчивость:</strong> условие{" "}
                <span className="font-mono text-sky-300">compare(right, left) &lt; 0</span>{" "}
                сохраняет исходный порядок равных ключей и в Asc, и в Desc.
              </p>
              <p>
                <strong className="text-slate-100">В 18.5× меньше размер перемещаемого элемента:</strong>{" "}
                переставляется 8-байтный <span className="font-mono">size_t</span> вместо 148-байтного <span className="font-mono">Book</span>; буфер <span className="font-mono">scratch[1000]</span> = 8 КБ лежит на стеке (0 вызовов <span className="font-mono">malloc</span>).
              </p>
            </div>

            {/* Real benchmark data from DEFENCE_RU.md */}
            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Замеры на data_large (990 книг, Linux Release)
              </div>
              <div className="space-y-1.5 font-mono text-xs tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">По году (SortByYear)</span>
                  <span className="text-emerald-300 font-semibold">0.07 мс</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">По цене (SortByPrice)</span>
                  <span className="text-emerald-300 font-semibold">0.09 мс</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">По названию (SortByTitle)</span>
                  <span className="text-sky-300 font-semibold">0.25 мс</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {["sortIndexes", "mergeRuns", "libraryRefreshView", "compareBookIndexes"].map((fn) => (
                <button
                  key={fn}
                  type="button"
                  onClick={() => onInspectFunction(fn)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-xs text-sky-300 transition-colors cursor-pointer"
                >
                  <Code2 className="w-3 h-3" aria-hidden="true" />
                  <span>{fn}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =================== MODE 3: DELETE STRATEGIES & LOAN GUARD ===================
  // Two-pointer compaction steps deleting free books with price <= 20.00 EUR (indexes 2 & 3 in data_demo)
  const compactSteps = [
    {
      read: 0,
      write: 0,
      arr: ["44.61 € (ост.)", "38.72 € (ост.)", "19.32 € (уд.)", "14.27 € (уд.)", "33.05 € (ост.)"],
      noteRu: "read=0 (Wolves, 44.61 €): > 20.00 € → оставляем на месте, write → 1.",
    },
    {
      read: 1,
      write: 1,
      arr: ["44.61 € (ост.)", "38.72 € (ост.)", "19.32 € (уд.)", "14.27 € (уд.)", "33.05 € (ост.)"],
      noteRu: "read=1 (Dark Tower, 38.72 €): > 20.00 € → оставляем на месте, write → 2.",
    },
    {
      read: 2,
      write: 2,
      arr: ["44.61 € (ост.)", "38.72 € (ост.)", "19.32 € (уд.)", "14.27 € (уд.)", "33.05 € (ост.)"],
      noteRu: "read=2 (Blindsight, 19.32 €): попадает в фильтр <= 20 € и не выдана → пропускаем, write остаётся 2.",
    },
    {
      read: 3,
      write: 2,
      arr: ["44.61 € (ост.)", "38.72 € (ост.)", "19.32 € (уд.)", "14.27 € (уд.)", "33.05 € (ост.)"],
      noteRu: "read=3 (Big Four, 14.27 €): попадает в фильтр <= 20 € и не выдана → пропускаем, write остаётся 2.",
    },
    {
      read: 4,
      write: 3,
      arr: ["44.61 € (ост.)", "38.72 € (ост.)", "33.05 € (ост.)", "хвост", "хвост"],
      noteRu: "read=4 (Capitalist Realism, 33.05 €): копируем books[4] в books[2], write → 3. Финал: bookCount = 3. Один проход O(n)!",
    },
  ];
  const curCompact = compactSteps[compactStep] ?? compactSteps[0];

  return (
    <div className="space-y-4">
      {/* 3 Delete scenarios selector */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDeleteTab("compact")}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            deleteTab === "compact"
              ? "bg-sky-500 text-slate-950"
              : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white"
          }`}
        >
          1. Уплотнение read/write (Shown & Delete by)
        </button>
        <button
          type="button"
          onClick={() => setDeleteTab("single")}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            deleteTab === "single"
              ? "bg-sky-500 text-slate-950"
              : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white"
          }`}
        >
          2. Одиночное удаление (сдвиг хвоста)
        </button>
        <button
          type="button"
          onClick={() => setDeleteTab("guard")}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            deleteTab === "guard"
              ? "bg-rose-500 text-slate-950"
              : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white"
          }`}
        >
          3. Атомарная защита выдач (BORROWED_MATCH)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
          {deleteTab === "compact" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-50 flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-sky-400" aria-hidden="true" />
                  <span>deleteBooksMatching(): однопроходное уплотнение двумя указателями</span>
                </h3>
                <span className="font-mono text-xs text-emerald-300">Сложность: O(n) вместо O(n²)</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {curCompact.arr.map((cell, i) => {
                  const isRead = i === curCompact.read;
                  const isWrite = i === curCompact.write;
                  const isTail = cell.includes("хвост");
                  const isRemoved = cell.includes("уд.");
                  return (
                    <div
                      key={i}
                      className={`rounded-lg border p-3 text-center transition-all ${
                        isTail
                          ? "bg-slate-900/30 border-slate-800 text-slate-500"
                          : isRead
                            ? "bg-sky-500/20 border-sky-400 text-slate-50"
                            : isRemoved
                              ? "bg-rose-500/10 border-rose-500/40 text-rose-200"
                              : "bg-emerald-500/10 border-emerald-500/40 text-emerald-200"
                      }`}
                    >
                      <div className="font-mono text-[10px] text-slate-400">books[{i}]</div>
                      <div className="font-mono text-xs font-semibold mt-1 whitespace-nowrap">
                        {cell}
                      </div>
                      <div className="font-mono text-[10px] mt-1.5 min-h-[16px] flex items-center justify-center gap-1.5">
                        {isRead && <span className="text-sky-300 font-semibold">read↑</span>}
                        {isWrite && <span className="text-amber-300 font-semibold">write↑</span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 text-sm text-slate-200">
                {curCompact.noteRu}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={compactStep === 0}
                    onClick={() => setCompactStep((s) => Math.max(0, s - 1))}
                    className="px-3 py-1.5 rounded-md bg-slate-800 text-slate-200 text-xs font-medium disabled:opacity-40 cursor-pointer"
                  >
                    Шаг назад
                  </button>
                  <button
                    type="button"
                    disabled={compactStep >= compactSteps.length - 1}
                    onClick={() =>
                      setCompactStep((s) => Math.min(compactSteps.length - 1, s + 1))
                    }
                    className="px-3 py-1.5 rounded-md bg-sky-500 text-slate-950 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Следующий шаг read++
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompactStep(0)}
                    className="px-2.5 py-1.5 rounded-md bg-slate-800 text-slate-300 text-xs cursor-pointer"
                  >
                    Сброс
                  </button>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  read={curCompact.read} · write={curCompact.write}
                </span>
              </div>
            </>
          )}

          {deleteTab === "single" && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-slate-50">
                libraryDeleteBook(): сдвиг хвоста массива влево
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                При удалении одной выбранной записи <span className="font-mono text-sky-300">books[idx]</span> сначала проверяется <span className="font-mono">bookHolder(library, isbn) == NULL</span>. Затем элементы <span className="font-mono">[idx + 1 .. bookCount - 1]</span> сдвигаются на 1 позицию влево, а <span className="font-mono">bookCount</span> уменьшается на 1.
              </p>
              <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 font-mono text-xs text-slate-200 space-y-1.5">
                <div className="text-slate-400">{"// Почему НЕ swap-with-last?"}</div>
                <div>{"for (size_t i = index; i + 1 < lib->bookCount; ++i) {"}</div>
                <div className="pl-4 text-sky-300">{"lib->books[i] = lib->books[i + 1];"}</div>
                <div>{"}"}</div>
                <div className="text-emerald-300">{"lib->bookCount -= 1;"}</div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                В отличие от «обмена с последним элементом» (swap-and-pop), сдвиг хвоста сохраняет естественный порядок добавления записей в массиве: а это важно для предсказуемого поведения устойчивой сортировки при равных ключах!
              </p>
            </div>
          )}

          {deleteTab === "guard" && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                <span>Атомарный отказ: попытка удалить диапазон, содержащий выданную книгу</span>
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Сценарий на реальном <span className="font-mono">data_demo</span>: пользователь запускает <span className="font-mono">Delete by → Year 2006..2016</span>. Под фильтр попадают 3 книги: две из них выданы читателям <span className="font-mono">R01</span> и <span className="font-mono">R02</span>:
              </p>
              <div className="space-y-1.5">
                {DEMO_BOOKS.filter((b) => b.year >= 2006 && b.year <= 2016).map((b) => (
                  <div
                    key={b.isbn}
                    className={`rounded-lg border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs ${
                      b.holderCode
                        ? "bg-rose-500/15 border-rose-500/60 text-rose-100"
                        : "bg-slate-900/60 border-slate-800 text-slate-300"
                    }`}
                  >
                    <span className="font-medium">
                      {b.title} ({b.year})
                    </span>
                    <span className="font-mono">
                      {b.holderCode
                        ? `ВЫДАНА → reader ${b.holderCode} (БЛОКИРОВКА!)`
                        : "Свободна, но НЕ удаляется (откат всей операции)"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="rounded-lg bg-rose-950/40 border border-rose-500/50 p-3.5 text-xs text-rose-200 font-mono">
                Результат: BORROWED_MATCH · deleted = 0 · &quot;Cannot delete the matching books because at least one is borrowed.&quot;
              </div>
            </div>
          )}
        </div>

        {/* Right: 3 Rules summary */}
        <div className="lg:col-span-4 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
          <h3 className="text-base font-bold text-slate-50">
            Три железных правила удаления
          </h3>
          <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">Без «дыр» и флагов isDeleted:</strong> массив всегда плотный (<span className="font-mono">0..count-1</span>), поэтому итерация, статистика и сохранение в .bin тривиальны.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">Проверка выдач ДО записи:</strong> массовое удаление проверяет <span className="font-mono">bookHolder()</span> заранее: база никогда не останется «наполовину удалённой».
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">Запрет пустого Delete by:</strong> пустой критерий отклоняется, чтобы случайно не стереть каталог. Для полной очистки нужно явно нажать Show all → Shown (N).
              </span>
            </li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            {["libraryDeleteBook", "deleteBooksMatching", "libraryDeleteBooksBy", "bookHolder"].map(
              (fn) => (
                <button
                  key={fn}
                  type="button"
                  onClick={() => onInspectFunction(fn)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-xs text-sky-300 transition-colors cursor-pointer"
                >
                  <Code2 className="w-3 h-3" aria-hidden="true" />
                  <span>{fn}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
