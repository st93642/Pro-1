"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Code2,
  CornerDownLeft,
  GitCommitHorizontal,
  Presentation,
  Search,
  X,
} from "lucide-react";
import {
  CALL_FLOW_SCENARIOS,
  SLIDE_DEFINITIONS,
} from "@/lib/presentation/architectureData";
import { ParsedFunction } from "@/lib/presentation/types";
import { useModalFocus } from "@/components/useModalFocus";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  functions: ParsedFunction[];
  onJumpToSlide: (slideIdx: number) => void;
  onJumpToFunction: (fnIdOrName: string) => void;
  onJumpToScenario: (scenarioId: string) => void;
}

type ResultItem =
  | {
      kind: "function";
      id: string;
      title: string;
      subtitle: string;
      meta: string;
      score: number;
      fnId: string;
    }
  | {
      kind: "slide";
      id: string;
      title: string;
      subtitle: string;
      meta: string;
      score: number;
      slideIdx: number;
    }
  | {
      kind: "scenario";
      id: string;
      title: string;
      subtitle: string;
      meta: string;
      score: number;
      scenarioId: string;
    };

function scoreText(query: string, primary: string, secondary: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const p = primary.toLowerCase();
  const s = secondary.toLowerCase();
  if (p === q) return 120;
  if (p.startsWith(q)) return 95;
  if (p.includes(q)) return 75;
  if (s.includes(q)) return 40;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => p.includes(t) || s.includes(t))) {
    return 55;
  }
  return 0;
}

export default function CommandPalette({
  open,
  onClose,
  functions,
  onJumpToSlide,
  onJumpToFunction,
  onJumpToScenario,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(open, panelRef);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<ResultItem[]>(() => {
    const q = query.trim();

    const fnItems: ResultItem[] = [];
    for (const fn of functions) {
      const sc = q
        ? scoreText(
            q,
            fn.name,
            `${fn.baseName} ${fn.signature} ${fn.file} ${fn.layer} ${fn.summary}`
          )
        : 10;
      if (sc > 0) {
        fnItems.push({
          kind: "function",
          id: `fn-${fn.id}`,
          title: `${fn.name}()`,
          subtitle: fn.summary || fn.signature,
          meta: fn.file.split("/").pop() ?? fn.file,
          score: sc,
          fnId: fn.id,
        });
      }
    }
    fnItems.sort((a, b) => b.score - a.score);

    const slideItems: ResultItem[] = [];
    SLIDE_DEFINITIONS.forEach((s, idx) => {
      const sc = q ? scoreText(q, `${s.number}. ${s.titleRu}`, `${s.shortTitleRu} ${s.keyTakeawayRu}`) : 20;
      if (sc > 0) {
        slideItems.push({
          kind: "slide",
          id: `slide-${s.id}`,
          title: `Слайд ${s.number}. ${s.titleRu}`,
          subtitle: s.keyTakeawayRu,
          meta: s.shortTitleRu,
          score: sc + (q ? 5 : 0),
          slideIdx: idx,
        });
      }
    });

    const scenarioItems: ResultItem[] = [];
    for (const sc of CALL_FLOW_SCENARIOS) {
      const stepFns = sc.steps.map((st) => st.functionName).join(" ");
      const score = q ? scoreText(q, sc.titleRu, `${sc.triggerRu} ${sc.summaryRu} ${stepFns}`) : 15;
      if (score > 0) {
        scenarioItems.push({
          kind: "scenario",
          id: `flow-${sc.id}`,
          title: sc.titleRu,
          subtitle: sc.triggerRu,
          meta: `${sc.steps.length} шагов`,
          score,
          scenarioId: sc.id,
        });
      }
    }

    if (!q) {
      return [
        ...slideItems.slice(0, 5),
        ...scenarioItems.slice(0, 3),
        ...fnItems.slice(0, 12),
      ];
    }

    return [
      ...fnItems.slice(0, 18),
      ...scenarioItems.slice(0, 6),
      ...slideItems.slice(0, 6),
    ].sort((a, b) => b.score - a.score);
  }, [query, functions]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  const executeItem = (item: ResultItem) => {
    onClose();
    if (item.kind === "function") {
      onJumpToFunction(item.fnId);
    } else if (item.kind === "slide") {
      onJumpToSlide(item.slideIdx);
    } else {
      onJumpToScenario(item.scenarioId);
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => (results.length > 0 ? (i + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) =>
          results.length > 0 ? (i - 1 + results.length) % results.length : 0
        );
      } else if (e.key === "Enter" && results[activeIdx]) {
        e.preventDefault();
        executeItem(results[activeIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/75 px-4 pt-16 sm:pt-24 print:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Быстрый поиск по 162 функциям, слайдам и сценариям"
            tabIndex={-1}
            className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0F172A] shadow-2xl overflow-hidden"
          >
            {/* Search input row */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800 bg-[#0B1120]">
              <Search className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск среди 162 функций C++, 10 слайдов и 6 сценариев (напр. mergeRuns, CRC, WAL)…"
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-list"
                aria-autocomplete="list"
                aria-activedescendant={
                  results.length > 0 ? "command-palette-option-" + activeIdx : undefined
                }
                data-autofocus=""
                className="flex-1 bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть поиск"
                className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Results list */}
            <div
              ref={listRef}
              id="command-palette-list"
              role="listbox"
              aria-label="Результаты поиска"
              className="max-h-[380px] overflow-y-auto divide-y divide-slate-800/70"
            >
              {results.length === 0 ? (
                <div className="px-6 py-10 text-center space-y-1">
                  <div className="text-sm font-medium text-slate-300">
                    Ничего не найдено по запросу «{query}»
                  </div>
                  <div className="text-xs text-slate-500">
                    Попробуйте имя C++-функции (например, <span className="font-mono text-sky-300">bookHolder</span>,{" "}
                    <span className="font-mono text-sky-300">writeJournal</span>,{" "}
                    <span className="font-mono text-sky-300">DateRange</span>) или тему на русском.
                  </div>
                </div>
              ) : (
                results.map((item, idx) => {
                  const selected = idx === activeIdx;
                  return (
                    <div
                      key={item.id}
                      id={"command-palette-option-" + idx}
                      data-idx={idx}
                      role="option"
                      aria-selected={selected}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => executeItem(item)}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        selected ? "bg-sky-500/15" : "hover:bg-slate-800/50"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`mt-0.5 w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                            item.kind === "function"
                              ? "bg-sky-500/15 text-sky-300"
                              : item.kind === "scenario"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-indigo-500/15 text-indigo-300"
                          }`}
                        >
                          {item.kind === "function" ? (
                            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : item.kind === "scenario" ? (
                            <GitCommitHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div
                            className={`text-sm font-semibold truncate ${
                              item.kind === "function" ? "font-mono text-slate-50" : "text-slate-100"
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-xs text-slate-400 truncate mt-0.5">
                            {item.subtitle}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums hidden sm:inline">
                          {item.meta}
                        </span>
                        {selected && (
                          <CornerDownLeft
                            className="w-3.5 h-3.5 text-sky-400"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Footer hint bar */}
            <div className="px-4 py-2 border-t border-slate-800 bg-[#0B1120] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <div className="flex items-center gap-3 font-mono">
                <span>↑↓ выбор</span>
                <span>Enter переход</span>
                <span>Esc закрыть</span>
              </div>
              <span className="font-mono tabular-nums text-slate-500">
                Показано: {results.length} · База: {functions.length} ф-й, {SLIDE_DEFINITIONS.length} слайдов,{" "}
                {CALL_FLOW_SCENARIOS.length} сценариев
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
