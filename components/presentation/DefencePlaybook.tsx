"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  MessageSquareQuote,
  Printer,
} from "lucide-react";
import { DefenceMaterial, PresentationStats } from "@/lib/presentation/types";
import { renderInlineFormatted } from "./inlineFormat";

interface DefencePlaybookProps {
  defence: DefenceMaterial;
  stats?: PresentationStats;
  onInspectFunction: (fnName: string) => void;
}

interface PrintSections {
  metrics: boolean;
  demoSteps: boolean;
  invalidCases: boolean;
  rehearsal: boolean;
  qa: boolean;
}

export default function DefencePlaybook({
  defence,
  stats,
  onInspectFunction,
}: DefencePlaybookProps) {
  const [tab, setTab] = useState<"demo" | "invalid" | "qa" | "rehearsal">("demo");
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [qaCategory, setQaCategory] = useState<string>("all");
  const [openQaId, setOpenQaId] = useState<string | null>(
    defence.qaItems[0]?.id ?? null
  );
  const [cheatSheetOpen, setCheatSheetOpen] = useState<boolean>(false);
  const [sections, setSections] = useState<PrintSections>({
    metrics: true,
    demoSteps: true,
    invalidCases: true,
    rehearsal: true,
    qa: false,
  });

  const toggleStep = (num: number) => {
    setDoneSteps((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
  };

  const toggleSection = (key: keyof PrintSections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const categories = Array.from(
    new Map(
      defence.qaItems.map((q) => [q.categoryId, q.categoryTitleRu])
    ).entries()
  );

  const visibleQa =
    qaCategory === "all"
      ? defence.qaItems
      : defence.qaItems.filter((q) => q.categoryId === qaCategory);

  if (cheatSheetOpen) {
    return (
      <div className="space-y-4">
        {/* Screen-only toolbar for print configuration */}
        <div className="rounded-xl border border-slate-700/80 bg-[#111C33] p-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setCheatSheetOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Назад к защите</span>
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {(
                [
                  ["metrics", "Паспорт & байты"],
                  ["demoSteps", `15 шагов (${defence.demoSteps.length})`],
                  ["invalidCases", `7 ошибок (${defence.invalidCases.length})`],
                  ["rehearsal", `6 ответов (${defence.rehearsalCards.length})`],
                  ["qa", `Все вопросы (${defence.qaItems.length})`],
                ] as [keyof PrintSections, string][]
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0B1120] border border-slate-700 text-slate-200 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={sections[key]}
                    onChange={() => toggleSection(key)}
                    className="accent-sky-400 cursor-pointer"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Печать / Сохранить в PDF</span>
          </button>
        </div>

        {/* High-contrast Paper Sheet (both on screen preview & @media print) */}
        <article className="rounded-xl border border-slate-300 bg-white text-slate-900 p-6 sm:p-8 shadow-xl space-y-6 print:rounded-none print:border-0 print:shadow-none print:p-0">
          {/* Paper Header */}
          <header className="border-b-2 border-slate-900 pb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-950">
                Шпаргалка к защите · Проект «Библиотека» (C++17 / Dear ImGui)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Источники: Project-1/DEFENCE_RU.md · MANPAGE_RU.md · src/core &amp; src/gui
              </p>
            </div>
            <div className="font-mono text-xs text-slate-700 tabular-nums">
              C++17 · {stats?.totalLinesOfCode ?? 2862} LOC · {stats?.totalFiles ?? 10} файлов ·{" "}
              {stats?.totalFunctionsInManpage ?? 162} функций
            </div>
          </header>

          {/* Section 1: Metrics & Binary Specs */}
          {sections.metrics && (
            <section className="space-y-2.5 print-break-avoid">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                1. Ключевые цифры, размеры структур и алгоритмы
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="border border-slate-300 rounded p-2.5">
                  <div className="text-slate-500">struct Book</div>
                  <div className="font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                    148 Б (pad[2])
                  </div>
                  <div className="text-[11px] text-slate-600">ISBN-13, цена в центах</div>
                </div>
                <div className="border border-slate-300 rounded p-2.5">
                  <div className="text-slate-500">struct Reader / Loan</div>
                  <div className="font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                    128 Б / 40 Б
                  </div>
                  <div className="text-[11px] text-slate-600">2×Date (12 Б), 1 выдача</div>
                </div>
                <div className="border border-slate-300 rounded p-2.5">
                  <div className="text-slate-500">Лимит &amp; память</div>
                  <div className="font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                    1000+1000 (~276 КБ)
                  </div>
                  <div className="text-[11px] text-slate-600">Фиксированный размер</div>
                </div>
                <div className="border border-slate-300 rounded p-2.5">
                  <div className="text-slate-500">WAL &amp; CRC-32</div>
                  <div className="font-mono font-bold text-slate-950 tabular-nums mt-0.5">
                    LIBJRNL1 (28 Б)
                  </div>
                  <div className="text-[11px] text-slate-600">IEEE 0xEDB88320 + .tmp</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-700 leading-relaxed">Память: массивы записей и представлений имеют фиксированный размер, буфер сортировки лежит на стеке. Для фильтров и сообщений используется <span className="font-mono">std::string</span>. По данным Massif, при загрузке кратковременно выделяются два файловых буфера, 8 192 и 4 096 байт.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-700">
                <div className="border border-slate-200 rounded p-2">
                  <strong className="text-slate-950">Поиск O(n):</strong>{" "}
                  линейный проход + <span className="font-mono">containsFolded</span> (без UB{" "}
                  <span className="font-mono">std::tolower</span>) + стражи{" "}
                  <span className="font-mono">INT32_MIN/MAX</span> +{" "}
                  <span className="font-mono">DateRange::contains</span>.
                </div>
                <div className="border border-slate-200 rounded p-2">
                  <strong className="text-slate-950">Сортировка O(n log n):</strong>{" "}
                  устойчивый Merge Sort по 8-байтным индексам (<span className="font-mono">18.5×</span>{" "}
                  меньше размер перемещаемого элемента, 0.07-0.25 мс на 990 книгах).
                </div>
                <div className="border border-slate-200 rounded p-2">
                  <strong className="text-slate-950">Удаление O(n):</strong>{" "}
                  сдвиг хвоста (1 запись), уплотнение <span className="font-mono">read/write</span>{" "}
                  (массово), атомарный запрет <span className="font-mono">BORROWED_MATCH</span>.
                </div>
              </div>
            </section>
          )}

          {/* Section 2: 15-Step Live Demo */}
          {sections.demoSteps && (
            <section className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                2. Сценарий живого показа (15 шагов, DEFENCE_RU.md §6.2)
              </h3>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-left text-[11px] text-slate-600">
                    <th className="py-1 pr-2 w-8">#</th>
                    <th className="py-1 pr-3 w-5/12">Действие</th>
                    <th className="py-1 pr-3">Ожидаемый результат</th>
                    <th className="py-1 w-36">Функции C++</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {defence.demoSteps.map((st) => (
                    <tr key={st.number} className="print-break-avoid align-top">
                      <td className="py-1.5 pr-2 font-mono font-bold text-slate-700 tabular-nums">
                        {st.number}
                      </td>
                      <td className="py-1.5 pr-3 font-medium text-slate-900">
                        {st.titleRu.replace(/`/g, "").replace(/\*\*/g, "")}
                      </td>
                      <td className="py-1.5 pr-3 text-slate-700">
                        {st.expectedResultRu.replace(/`/g, "").replace(/\*\*/g, "")}
                      </td>
                      <td className="py-1.5 font-mono text-[10px] text-slate-700">
                        {st.codeRefs.join(", ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Section 3: 7 Rejected Inputs */}
          {sections.invalidCases && (
            <section className="space-y-2 print-break-avoid">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                3. Отклоняемый ввод и точные ошибки (DEFENCE_RU.md §6.3)
              </h3>
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-left text-[11px] text-slate-600">
                    <th className="py-1 pr-3 w-5/12">Некорректный сценарий</th>
                    <th className="py-1 pr-3">Точное сообщение C++</th>
                    <th className="py-1 w-40">Проверка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {defence.invalidCases.map((ic, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-1.5 pr-3 text-slate-900">
                        {ic.scenarioRu.replace(/`/g, "").replace(/\*\*/g, "")}
                      </td>
                      <td className="py-1.5 pr-3 font-mono text-[11px] text-rose-800">
                        &quot;{ic.expectedError}&quot;
                      </td>
                      <td className="py-1.5 font-mono text-[10px] text-slate-700">
                        {ic.checkedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* Section 4: 6 Verbatim Rehearsal Answers */}
          {sections.rehearsal && (
            <section className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                4. Шесть готовых ответов для репетиции
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {defence.rehearsalCards.map((card, i) => (
                  <div
                    key={card.id}
                    className="border border-slate-300 rounded p-2.5 space-y-1 print-break-avoid"
                  >
                    <div className="text-xs font-bold text-slate-950">
                      <span className="font-mono mr-1.5">0{i + 1}.</span>
                      {card.topicRu}
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {card.scriptRu.replace(/`/g, "").replace(/\*\*/g, "")}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Section 5: Full Examiner Q&A (optional) */}
          {sections.qa && (
            <section className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 border-b border-slate-300 pb-1">
                5. Расширенные ответы на вопросы комиссии ({defence.qaItems.length})
              </h3>
              <div className="space-y-2">
                {defence.qaItems.map((qa, idx) => (
                  <div
                    key={qa.id}
                    className="border border-slate-200 rounded p-2.5 space-y-1 print-break-avoid"
                  >
                    <div className="text-xs font-bold text-slate-950">
                      {idx + 1}. {qa.questionRu.replace(/`/g, "").replace(/\*\*/g, "")}
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                      {qa.answerRu.replace(/`/g, "").replace(/\*\*/g, "")}
                    </p>
                    {qa.codeRefs.length > 0 && (
                      <div className="font-mono text-[10px] text-slate-600">
                        Код: {qa.codeRefs.join(", ")}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sub-tabs + Printable Cheat Sheet CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "demo" as const, label: `Живой показ (${defence.demoSteps.length} шагов)`, icon: ClipboardCheck },
            { id: "invalid" as const, label: `Отклоняемый ввод (${defence.invalidCases.length})`, icon: AlertTriangle },
            { id: "qa" as const, label: `Вопросы комиссии (${defence.qaItems.length})`, icon: HelpCircle },
            { id: "rehearsal" as const, label: `6 ответов для репетиции`, icon: MessageSquareQuote },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-sky-500 text-slate-950"
                    : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setCheatSheetOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111C33] border border-sky-400/50 text-xs font-semibold text-sky-200 hover:bg-sky-500/15 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Шпаргалка для печати / PDF</span>
          </button>

          <Link
            href="/demo"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
          >
            <span>Открыть веб-демо</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Tab 1: 15-step live demo checklist */}
      {tab === "demo" && (
        <div className="rounded-xl border border-slate-700/70 bg-[#111C33] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 bg-[#0F172A] flex items-center justify-between text-xs">
            <span className="text-slate-300 font-medium">
              Порядок показа из DEFENCE_RU.md §6.2 (кликайте по шагам, чтобы отмечать выполненные)
            </span>
            <span className="font-mono text-sky-300 tabular-nums">
              Отмечено: {doneSteps.length} / {defence.demoSteps.length}
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 max-h-[500px] overflow-y-auto">
            {defence.demoSteps.map((step) => {
              const checked = doneSteps.includes(step.number);
              return (
                <div
                  key={step.number}
                  className={`px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-start transition-colors ${
                    checked ? "bg-emerald-500/5" : "hover:bg-slate-800/35"
                  }`}
                >
                  <div className="lg:col-span-5 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleStep(step.number)}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        checked
                          ? "bg-emerald-500 border-emerald-400 text-slate-950"
                          : "border-slate-600 bg-[#0B1120] text-transparent hover:border-sky-400"
                      }`}
                      aria-label={`Отметить шаг ${step.number}`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <span className="font-mono text-xs text-sky-300 mr-2 tabular-nums">
                        #{step.number}
                      </span>
                      <span
                        className={`text-sm ${
                          checked ? "text-slate-400 line-through" : "text-slate-100 font-medium"
                        }`}
                      >
                        {renderInlineFormatted(step.titleRu)}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-4 text-xs text-slate-300 leading-relaxed">
                    {renderInlineFormatted(step.expectedResultRu)}
                  </div>

                  <div className="lg:col-span-3 flex flex-wrap gap-1.5">
                    {step.codeRefs.map((ref) => (
                      <button
                        key={`${step.number}-${ref}`}
                        type="button"
                        onClick={() => onInspectFunction(ref)}
                        className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-[11px] text-sky-300 transition-colors cursor-pointer"
                      >
                        {ref}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: 7 rejected inputs */}
      {tab === "invalid" && (
        <div className="rounded-xl border border-slate-700/70 bg-[#111C33] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 bg-[#0F172A] text-xs text-slate-300 font-medium">
            Отклоняемый ввод и точные сообщения об ошибках (DEFENCE_RU.md §6.3)
          </div>
          <div className="divide-y divide-slate-800/80">
            {defence.invalidCases.map((item, idx) => (
              <div
                key={idx}
                className="px-4 py-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center text-xs"
              >
                <div className="lg:col-span-5 text-slate-100 font-medium">
                  {renderInlineFormatted(item.scenarioRu)}
                </div>
                <div className="lg:col-span-4 font-mono text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded px-2.5 py-1.5">
                  &quot;{item.expectedError}&quot;
                </div>
                <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-1.5">
                  {item.checkedBy.split("/").map((fnName) => {
                    const clean = fnName.trim();
                    return (
                      <button
                        key={clean}
                        type="button"
                        onClick={() => onInspectFunction(clean)}
                        className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-[11px] text-sky-300 transition-colors cursor-pointer"
                      >
                        {clean}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Q&A Accordion */}
      {tab === "qa" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setQaCategory("all")}
              className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                qaCategory === "all"
                  ? "bg-sky-500 text-slate-950 font-semibold"
                  : "bg-[#111C33] text-slate-300 border border-slate-800"
              }`}
            >
              Все разделы ({defence.qaItems.length})
            </button>
            {categories.map(([id, title]) => (
              <button
                key={id}
                type="button"
                onClick={() => setQaCategory(id)}
                className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                  qaCategory === id
                    ? "bg-sky-500/20 text-sky-200 border border-sky-400"
                    : "bg-[#111C33] text-slate-400 border border-slate-800 hover:text-slate-200"
                }`}
              >
                {title}
              </button>
            ))}
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {visibleQa.map((qa) => {
              const isOpen = openQaId === qa.id;
              return (
                <div
                  key={qa.id}
                  className="rounded-xl border border-slate-700/70 bg-[#111C33] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenQaId(isOpen ? null : qa.id)}
                    className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-sky-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                      )}
                      <span className="text-sm font-semibold text-slate-100">
                        {renderInlineFormatted(qa.questionRu)}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 hidden sm:inline">
                      {qa.categoryTitleRu}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-2.5">
                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                        {renderInlineFormatted(qa.answerRu)}
                      </p>
                      {qa.codeRefs.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {qa.codeRefs.map((ref) => (
                            <button
                              key={ref}
                              type="button"
                              onClick={() => onInspectFunction(ref)}
                              className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-xs text-sky-300 cursor-pointer"
                            >
                              {ref}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 4: 6 Verbatim Rehearsal Cards */}
      {tab === "rehearsal" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {defence.rehearsalCards.map((card, i) => (
            <div
              key={card.id}
              className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-mono text-sky-300">
                <span>Ответ 0{i + 1}</span>
                <span className="text-slate-600">·</span>
                <span className="font-sans font-semibold text-slate-100 text-sm">
                  {card.topicRu}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">
                {renderInlineFormatted(card.scriptRu)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
