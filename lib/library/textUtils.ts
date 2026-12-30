import {
  DateRange,
  EMPTY_DATE,
  ISBN13_LENGTH,
  LibraryDate,
  NumberRange,
  YEAR_MAX,
  YEAR_MIN,
} from "./types";

const CENTS_PER_EURO = 100;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const INT32_MAX = 2147483647;

export const BAD_YEAR_FROM = "Year from is not a whole number.";
export const BAD_YEAR_TO = "Year to is not a whole number.";
export const BAD_PRICE_FROM = "Price from is not a valid price.";
export const BAD_PRICE_TO = "Price to is not a valid price.";
export const BAD_DATE = "Enter a valid date as DD.MM.YYYY.";
export const BAD_ORDER = "The from value must not be after the to value.";

const textEncoder = new TextEncoder();

export function utf8ByteLength(text: string): number {
  return textEncoder.encode(text).length;
}

export function isDigitChar(ch: string): boolean {
  if (ch.length !== 1) return false;
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57;
}

export function isValidIsbn13(isbn: string): boolean {
  if (isbn.length !== ISBN13_LENGTH) return false;
  for (let i = 0; i < ISBN13_LENGTH; i++) {
    if (!isDigitChar(isbn[i])) return false;
  }
  return true;
}

function foldAsciiCode(code: number): number {
  if (code >= 65 && code <= 90) return code + 32;
  return code;
}

export function compareInt32(left: number, right: number): number {
  return (left > right ? 1 : 0) - (left < right ? 1 : 0);
}

export function compareFolded(left: string, right: string): number {
  const len = Math.min(left.length, right.length);
  for (let i = 0; i < len; i++) {
    const diff = compareInt32(
      foldAsciiCode(left.charCodeAt(i)),
      foldAsciiCode(right.charCodeAt(i))
    );
    if (diff !== 0) return diff;
  }
  return compareInt32(left.length, right.length);
}

export function containsFolded(text: string, pattern: string): boolean {
  if (pattern.length === 0) return true;
  if (pattern.length > text.length) return false;
  for (let i = 0; i <= text.length - pattern.length; i++) {
    let matched = true;
    for (let j = 0; j < pattern.length; j++) {
      if (foldAsciiCode(text.charCodeAt(i + j)) !== foldAsciiCode(pattern.charCodeAt(j))) {
        matched = false;
        break;
      }
    }
    if (matched) return true;
  }
  return false;
}

export function parseIntText(text: string): { ok: true; value: number } | { ok: false } {
  if (text.length === 0) return { ok: false };
  for (let i = 0; i < text.length; i++) {
    if (!isDigitChar(text[i])) return { ok: false };
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 0 || value > INT32_MAX) {
    return { ok: false };
  }
  return { ok: true, value };
}

export function formatPrice(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(cents));
  const euros = Math.floor(abs / CENTS_PER_EURO);
  const rem = abs % CENTS_PER_EURO;
  return `${sign}${euros}.${String(rem).padStart(2, "0")}`;
}

export function parsePrice(text: string): { ok: true; cents: number } | { ok: false } {
  if (text.length === 0) return { ok: false };
  const dotIndex = text.indexOf(".");
  let eurosText = text;
  let fraction = 0;

  if (dotIndex !== -1) {
    if (text.indexOf(".", dotIndex + 1) !== -1) return { ok: false };
    eurosText = text.slice(0, dotIndex);
    const fracText = text.slice(dotIndex + 1);
    if (fracText.length < 1 || fracText.length > 2) return { ok: false };
    const fracParsed = parseIntText(fracText);
    if (!fracParsed.ok) return { ok: false };
    fraction = fracText.length === 1 ? fracParsed.value * 10 : fracParsed.value;
  }

  const eurosParsed = parseIntText(eurosText);
  if (!eurosParsed.ok) return { ok: false };
  if (eurosParsed.value > Math.floor((INT32_MAX - fraction) / CENTS_PER_EURO)) {
    return { ok: false };
  }
  return { ok: true, cents: eurosParsed.value * CENTS_PER_EURO + fraction };
}

export function isEmptyDate(date: LibraryDate): boolean {
  return date.year === 0 && date.month === 0 && date.day === 0;
}

export function compareDate(left: LibraryDate, right: LibraryDate): number {
  if (left.year !== right.year) return compareInt32(left.year, right.year);
  if (left.month !== right.month) return compareInt32(left.month, right.month);
  return compareInt32(left.day, right.day);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function monthDays(year: number, month: number): number {
  return MONTH_DAYS[month - 1] + (month === 2 && isLeapYear(year) ? 1 : 0);
}

export function isValidDate(date: LibraryDate): boolean {
  return (
    Number.isInteger(date.year) &&
    Number.isInteger(date.month) &&
    Number.isInteger(date.day) &&
    date.year >= YEAR_MIN &&
    date.year <= YEAR_MAX &&
    date.month >= 1 &&
    date.month <= 12 &&
    date.day >= 1 &&
    date.day <= monthDays(date.year, date.month)
  );
}

export function parseDate(text: string): { ok: true; date: LibraryDate } | { ok: false } {
  if (text.length !== 10 || text[2] !== "." || text[5] !== ".") {
    return { ok: false };
  }
  for (let i = 0; i < 10; i++) {
    if (i !== 2 && i !== 5 && !isDigitChar(text[i])) return { ok: false };
  }
  const day = Number(text.slice(0, 2));
  const month = Number(text.slice(3, 5));
  const year = Number(text.slice(6, 10));
  const value: LibraryDate = { year, month, day };
  if (!isValidDate(value)) return { ok: false };
  return { ok: true, date: value };
}

export function formatDate(date: LibraryDate): string {
  if (isEmptyDate(date)) return "none";
  return `${String(date.day).padStart(2, "0")}.${String(date.month).padStart(2, "0")}.${String(
    date.year
  ).padStart(4, "0")}`;
}

export function formDate(date: LibraryDate): string {
  return isEmptyDate(date) ? "" : formatDate(date);
}

export function rangeContains(range: NumberRange, value: number): boolean {
  if (range.from !== null && value < range.from) return false;
  if (range.to !== null && value > range.to) return false;
  return true;
}

export function rangeLimited(range: NumberRange): boolean {
  return range.from !== null || range.to !== null;
}

export function dateRangeContains(range: DateRange, value: LibraryDate): boolean {
  if (!isEmptyDate(range.from) && compareDate(value, range.from) < 0) return false;
  if (!isEmptyDate(range.to) && compareDate(value, range.to) > 0) return false;
  return true;
}

export function dateRangeLimited(range: DateRange): boolean {
  return !isEmptyDate(range.from) || !isEmptyDate(range.to);
}

export function parseNumberBounds(
  fromText: string,
  toText: string,
  mode: "year" | "price"
): { ok: true; range: NumberRange } | { ok: false; error: string } {
  let from: number | null = null;
  let to: number | null = null;

  if (fromText.length > 0) {
    if (mode === "year") {
      const parsed = parseIntText(fromText);
      if (!parsed.ok) return { ok: false, error: BAD_YEAR_FROM };
      from = parsed.value;
    } else {
      const parsed = parsePrice(fromText);
      if (!parsed.ok) return { ok: false, error: BAD_PRICE_FROM };
      from = parsed.cents;
    }
  }

  if (toText.length > 0) {
    if (mode === "year") {
      const parsed = parseIntText(toText);
      if (!parsed.ok) return { ok: false, error: BAD_YEAR_TO };
      to = parsed.value;
    } else {
      const parsed = parsePrice(toText);
      if (!parsed.ok) return { ok: false, error: BAD_PRICE_TO };
      to = parsed.cents;
    }
  }

  if (from !== null && to !== null && from > to) {
    return { ok: false, error: BAD_ORDER };
  }

  return { ok: true, range: { from, to } };
}

export function parseDateBounds(
  fromText: string,
  toText: string
): { ok: true; range: DateRange } | { ok: false; error: string } {
  let from: LibraryDate = { ...EMPTY_DATE };
  let to: LibraryDate = { ...EMPTY_DATE };

  if (fromText.length > 0) {
    const parsed = parseDate(fromText);
    if (!parsed.ok) return { ok: false, error: BAD_DATE };
    from = parsed.date;
  }

  if (toText.length > 0) {
    const parsed = parseDate(toText);
    if (!parsed.ok) return { ok: false, error: BAD_DATE };
    to = parsed.date;
  }

  if (fromText.length > 0 && toText.length > 0 && compareDate(from, to) > 0) {
    return { ok: false, error: BAD_ORDER };
  }

  return { ok: true, range: { from, to } };
}

export function pluralWord(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}
