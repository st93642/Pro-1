"use client";

import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import { LibraryStatistics } from "@/lib/library/types";
import { formatPrice } from "@/lib/library/textUtils";
import { DEMO_STRINGS, DemoLocale } from "@/lib/library/i18n";

export interface StatsStatusBarProps {
  bookCount: number;
  stats: LibraryStatistics;
  unsaved: boolean;
  statusOk: boolean;
  statusText: string;
  locale: DemoLocale;
}

export default function StatsStatusBar({
  bookCount,
  stats,
  unsaved,
  statusOk,
  statusText,
  locale,
}: StatsStatusBarProps) {
  const t = DEMO_STRINGS[locale];

  return (
    <footer className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6 py-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 text-xs">
        {/* Live status message & unsaved indicator */}
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${
              unsaved
                ? "text-amber-700 dark:text-amber-400"
                : "text-emerald-700 dark:text-emerald-400"
            }`}
          >
            {unsaved ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{unsaved ? t.common.unsavedChanges : t.common.saved}</span>
          </span>

          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>

          <span
            role={statusOk ? "status" : "alert"}
            className={`inline-flex items-center gap-1.5 truncate ${
              statusOk
                ? "text-slate-600 dark:text-slate-300"
                : "text-red-600 dark:text-red-400 font-medium"
            }`}
            title={statusText}
          >
            {!statusOk && <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            <span className="truncate">{statusText}</span>
          </span>
        </div>

        {/* Live catalog & loan statistics (tabular numerals) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          <span>
            <span className="font-sans text-slate-500 dark:text-slate-400">{t.statsBar.books}</span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {bookCount}
            </strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span>
            <span className="font-sans text-slate-500 dark:text-slate-400">
              {t.statsBar.totalValue}
            </span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {formatPrice(stats.totalCents)} EUR
            </strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span>
            <span className="font-sans text-slate-500 dark:text-slate-400">
              {t.statsBar.avgPrice}
            </span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {bookCount === 0
                ? t.statsBar.emptyLibrary
                : `${formatPrice(stats.averageCents)} EUR`}
            </strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span>
            <span className="font-sans text-slate-500 dark:text-slate-400">{t.statsBar.loans}</span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {stats.borrowedCount}
            </strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
            ·
          </span>
          <span>
            <span className="font-sans text-slate-500 dark:text-slate-400">
              {t.statsBar.loanValue}
            </span>
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {stats.borrowedCount === 0
                ? t.statsBar.noLoans
                : `${formatPrice(stats.borrowedCents)} EUR`}
            </strong>
          </span>
        </div>
      </div>
    </footer>
  );
}
