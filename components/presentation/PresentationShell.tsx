"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  LayoutGrid,
  NotebookPen,
  Presentation,
  Search,
} from "lucide-react";
import { SLIDE_DEFINITIONS } from "@/lib/presentation/architectureData";
import { PresentationPayload } from "@/lib/presentation/types";
import ProjectOverviewSlide from "./ProjectOverviewSlide";
import ArchitectureStage from "./ArchitectureStage";
import MemoryBinaryBlueprint from "./MemoryBinaryBlueprint";
import CallFlowExplorer from "./CallFlowExplorer";
import AlgorithmLab from "./AlgorithmLab";
import WalJournalSimulator from "./WalJournalSimulator";
import FunctionExplorer from "./FunctionExplorer";
import DefencePlaybook from "./DefencePlaybook";
import CommandPalette from "./CommandPalette";

interface PresentationShellProps {
  payload: PresentationPayload;
}

export default function PresentationShell({ payload }: PresentationShellProps) {
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [viewMode, setViewMode] = useState<"slides" | "atlas">("slides");
  const [notesOpen, setNotesOpen] = useState<boolean>(false);
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [requestedFunction, setRequestedFunction] = useState<string | null>(null);
  const [requestedScenarioId, setRequestedScenarioId] = useState<string | null>(null);

  const currentSlide = SLIDE_DEFINITIONS[slideIdx] ?? SLIDE_DEFINITIONS[0];

  const goToSlide = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(SLIDE_DEFINITIONS.length - 1, idx));
    setViewMode("slides");
    setSlideIdx(clamped);
  }, []);

  const handleInspectFunction = useCallback((fnNameOrId: string) => {
    setRequestedFunction(fnNameOrId);
    setViewMode("slides");
    setSlideIdx(8);
  }, []);

  const handleJumpToScenario = useCallback((scenarioId: string) => {
    setRequestedScenarioId(scenarioId);
    setViewMode("slides");
    setSlideIdx(3);
  }, []);

  // Global Ctrl+K / Cmd+K quick-jump palette shortcut
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onGlobalKey);
    return () => window.removeEventListener("keydown", onGlobalKey);
  }, []);

  // ArrowLeft / ArrowRight slide navigation (paused while palette is open)
  useEffect(() => {
    if (viewMode !== "slides" || paletteOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        setSlideIdx((i) => Math.min(SLIDE_DEFINITIONS.length - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, paletteOpen]);

  const topNavActive = (group: "slides" | "map" | "algorithms" | "functions") => {
    if (group === "map") return slideIdx === 1 || slideIdx === 3;
    if (group === "algorithms")
      return slideIdx === 4 || slideIdx === 5 || slideIdx === 6 || slideIdx === 7;
    if (group === "functions") return slideIdx === 8;
    return slideIdx === 0 || slideIdx === 2 || slideIdx === 9;
  };

  return (
    <div className="print-deck min-h-screen flex flex-col blueprint-grid text-slate-100 print:bg-white print:text-black">
      {/* Strict 3-Zone Top Bar (Single Row) */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-800/90 bg-[#0B1120]/95 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4 print:hidden">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => goToSlide(0)}
          className="text-xs sm:text-base font-bold tracking-tight text-slate-50 truncate min-w-0 hover:text-sky-300 transition-colors cursor-pointer"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Проект «Библиотека» · C++17
        </button>

        {/* Zone 2: 4 single-line top navigation items */}
        <nav
          aria-label="Разделы презентации"
          className="hidden lg:flex items-center gap-1.5 shrink-0"
        >
          {[
            { label: "Слайды", group: "slides" as const, targetSlide: 0 },
            { label: "3D/2D Карта", group: "map" as const, targetSlide: 1 },
            { label: "Алгоритмы", group: "algorithms" as const, targetSlide: 4 },
            {
              label: `${payload.stats.totalFunctionsInManpage} Функций`,
              group: "functions" as const,
              targetSlide: 8,
            },
          ].map((nav) => {
            const active = topNavActive(nav.group);
            return (
              <button
                key={nav.label}
                type="button"
                onClick={() => goToSlide(nav.targetSlide)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? "bg-sky-500/15 text-sky-300"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary CTA -> Live Library Manager Demo */}
        <div className="flex items-center shrink-0">
          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 rounded-md bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Веб-демо</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Secondary Deck / Atlas Ribbon */}
      <div className="border-b border-slate-800/80 bg-[#0F172A] px-4 sm:px-6 py-2 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Mode toggle: Слайды vs Атлас */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("slides")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "slides"
                  ? "bg-slate-800 text-sky-300 border border-slate-700"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Слайды</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("atlas")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                viewMode === "atlas"
                  ? "bg-slate-800 text-sky-300 border border-slate-700"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Атлас</span>
            </button>
          </div>

          {/* 10-slide quick-jump strip */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full py-0.5">
            {SLIDE_DEFINITIONS.map((s, idx) => {
              const active = idx === slideIdx && viewMode === "slides";
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setViewMode("slides");
                    goToSlide(idx);
                  }}
                  title={`${s.number}. ${s.titleRu}`}
                  className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-500 text-slate-950 font-semibold"
                      : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
                  }`}
                >
                  <span className="font-mono tabular-nums mr-1">{s.number}.</span>
                  <span>{s.shortTitleRu}</span>
                </button>
              );
            })}
          </div>

          {/* Right secondary tools: Ctrl+K Quick Jump + Speaker Notes */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-700/80 bg-[#0B1120] text-xs font-medium text-slate-300 hover:border-sky-400 hover:text-white transition-colors cursor-pointer"
              title="Быстрый переход к любой из 162 функций, слайдов или сценариев"
            >
              <Search className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>Поиск</span>
              <span className="font-mono text-[10px] text-slate-500 hidden sm:inline">
                Ctrl+K
              </span>
            </button>

            {viewMode === "slides" && (
              <button
                type="button"
                onClick={() => setNotesOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${
                  notesOpen
                    ? "bg-amber-500/20 text-amber-200 border border-amber-400/50"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <NotebookPen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Заметки</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Stage */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
        {viewMode === "atlas" ? (
          /* Atlas Overview Grid: jump straight to any module on examiner question */
          <div className="space-y-4">
            <div>
              <h1
                className="text-2xl font-bold text-slate-50"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Интерактивный Атлас проекта (10 разделов)
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Мгновенный переход к любой схеме, симулятору алгоритма или функции по вопросу комиссии
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SLIDE_DEFINITIONS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSlideIdx(idx);
                    setViewMode("slides");
                  }}
                  className="text-left rounded-xl border border-slate-700/70 bg-[#111C33] hover:border-sky-400/70 p-4 space-y-2 transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-sky-300">
                    <span>Раздел {String(s.number).padStart(2, "0")}</span>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-sky-400 transition-colors" />
                  </div>
                  <div className="text-base font-bold text-slate-50 group-hover:text-sky-200 transition-colors">
                    {s.titleRu}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">
                    {s.keyTakeawayRu}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Active Slide View */
          <div className="space-y-5">
            {/* Consistent Slide Heading / Prev-Next Bar across ALL 10 slides (including Slide 1) */}
            {slideIdx === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <div className="text-xs font-mono text-sky-400 tabular-nums">
                  Слайд 1 из {SLIDE_DEFINITIONS.length} · Титульный обзор проекта
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111C33] border border-slate-700 text-xs font-medium text-slate-200 opacity-40 cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Назад</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 transition-colors cursor-pointer"
                  >
                    <span>Далее: 3D/2D Архитектура</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
                <div className="space-y-1 max-w-3xl">
                  <div className="text-xs font-mono text-sky-400 tabular-nums">
                    Слайд {currentSlide.number} из {SLIDE_DEFINITIONS.length}
                  </div>
                  <h1
                    className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-50"
                    style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}
                  >
                    {currentSlide.titleRu}
                  </h1>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {currentSlide.keyTakeawayRu}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={slideIdx === 0}
                    onClick={() => goToSlide(slideIdx - 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111C33] border border-slate-700 text-xs font-medium text-slate-200 hover:border-sky-400 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Назад</span>
                  </button>
                  <button
                    type="button"
                    disabled={slideIdx === SLIDE_DEFINITIONS.length - 1}
                    onClick={() => goToSlide(slideIdx + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold hover:bg-sky-400 disabled:opacity-40 transition-colors cursor-pointer"
                  >
                    <span>Далее</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {/* Collapsible Presenter Notes Drawer */}
            <AnimatePresence initial={false}>
              {notesOpen && (
                <motion.aside
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 space-y-2 print:hidden"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Тезисы докладчика для слайда {currentSlide.number}</span>
                  </div>
                  <ul className="space-y-1 text-xs text-amber-100/90 leading-relaxed">
                    {currentSlide.speakerNotesRu.map((note) => (
                      <li key={note} className="flex items-start gap-2">
                        <span className="text-amber-400">•</span>
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </motion.aside>
              )}
            </AnimatePresence>

            {/* Active Slide Body */}
            <motion.div
              key={currentSlide.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              {slideIdx === 0 && (
                <ProjectOverviewSlide
                  stats={payload.stats}
                  onGoToSlide={goToSlide}
                />
              )}
              {slideIdx === 1 && (
                <ArchitectureStage
                  functions={payload.functions}
                  onInspectFunction={handleInspectFunction}
                />
              )}
              {slideIdx === 2 && <MemoryBinaryBlueprint />}
              {slideIdx === 3 && (
                <CallFlowExplorer
                  onInspectFunction={handleInspectFunction}
                  requestedScenarioId={requestedScenarioId}
                  onClearRequestedScenario={() => setRequestedScenarioId(null)}
                />
              )}
              {slideIdx === 4 && (
                <AlgorithmLab
                  mode="search"
                  onInspectFunction={handleInspectFunction}
                />
              )}
              {slideIdx === 5 && (
                <AlgorithmLab
                  mode="sort"
                  onInspectFunction={handleInspectFunction}
                />
              )}
              {slideIdx === 6 && (
                <AlgorithmLab
                  mode="delete"
                  onInspectFunction={handleInspectFunction}
                />
              )}
              {slideIdx === 7 && (
                <WalJournalSimulator
                  onInspectFunction={handleInspectFunction}
                />
              )}
              {slideIdx === 8 && (
                <FunctionExplorer
                  functions={payload.functions}
                  fileSummaries={payload.fileSummaries}
                  requestedTarget={requestedFunction}
                  onClearRequestedTarget={() => setRequestedFunction(null)}
                />
              )}
              {slideIdx === 9 && (
                <DefencePlaybook
                  defence={payload.defence}
                  stats={payload.stats}
                  onInspectFunction={handleInspectFunction}
                />
              )}
            </motion.div>
          </div>
        )}
      </main>

      {/* Subtle Footer with Slide Keyboard Hint */}
      <footer className="border-t border-slate-800/80 bg-[#0B1120] px-4 sm:px-6 py-2.5 text-xs text-slate-400 print:hidden">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            Источники:{" "}
            <span className="font-mono text-slate-300">Project-1/MANPAGE_RU.md</span> ·{" "}
            <span className="font-mono text-slate-300">DEFENCE_RU.md</span> ·{" "}
            <span className="font-mono text-slate-300">src/core &amp; src/gui</span>
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            ← / → слайды · Ctrl+K быстрый поиск · Слайд {currentSlide.number}/{SLIDE_DEFINITIONS.length}
          </span>
        </div>
      </footer>

      {/* Global Ctrl+K Quick-Jump Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        functions={payload.functions}
        onJumpToSlide={goToSlide}
        onJumpToFunction={handleInspectFunction}
        onJumpToScenario={handleJumpToScenario}
      />
    </div>
  );
}
