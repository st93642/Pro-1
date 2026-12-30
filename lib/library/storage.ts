import { DatasetId, LibraryData } from "./types";

const PREFIX = "project1_library_manager_v1";
const ACTIVE_DATASET_KEY = `${PREFIX}:active_dataset`;
const THEME_KEY = `${PREFIX}:theme`;
const LOCALE_KEY = `${PREFIX}:locale`;
export const LOCALE_COOKIE = `${PREFIX}_locale`;

function datasetKey(id: DatasetId): string {
  return `${PREFIX}:dataset:${id}`;
}

export function loadActiveDatasetId(): DatasetId {
  if (typeof window === "undefined") return "demo";
  const value = window.localStorage.getItem(ACTIVE_DATASET_KEY);
  if (value === "demo" || value === "large" || value === "empty") {
    return value;
  }
  return "demo";
}

export function saveActiveDatasetId(id: DatasetId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_DATASET_KEY, id);
  } catch {
    // Ignore storage quota errors for preference keys
  }
}

export function loadSavedLibrary(id: DatasetId): LibraryData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(datasetKey(id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LibraryData;
    if (!parsed || !Array.isArray(parsed.books) || !Array.isArray(parsed.readers)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLibraryToLocal(
  id: DatasetId,
  library: LibraryData
): { ok: true } | { ok: false; error: string } {
  if (typeof window === "undefined") {
    return { ok: false, error: "Browser storage is unavailable." };
  }
  try {
    window.localStorage.setItem(datasetKey(id), JSON.stringify(library));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not write to browser localStorage.";
    return { ok: false, error: `Save failed. ${message}` };
  }
}

export function clearSavedLibrary(id: DatasetId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(datasetKey(id));
  } catch {
    // Ignore
  }
}

export function loadStoredTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem(THEME_KEY);
  if (saved === "dark" || saved === "light") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function saveStoredTheme(theme: "light" | "dark"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

function readLocaleCookie(): string | null {
  const match = document.cookie.match(new RegExp("(?:^|; )" + LOCALE_COOKIE + "=(en|ru)(?:;|$)"));
  return match ? match[1] : null;
}

export function loadStoredLocale(): "en" | "ru" {
  if (typeof window === "undefined") return "en";
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(LOCALE_KEY);
  } catch {
    saved = null;
  }
  if (saved !== "ru" && saved !== "en") saved = readLocaleCookie();
  return saved === "ru" ? "ru" : "en";
}

export function saveStoredLocale(locale: "en" | "ru"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    // Ignore
  }
  document.cookie = LOCALE_COOKIE + "=" + locale + "; path=/; max-age=31536000; samesite=lax";
}

export function downloadBinaryFile(fileName: string, bytes: Uint8Array): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
