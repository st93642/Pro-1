"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  ExternalLink,
  HelpCircle,
  MessageSquareQuote,
} from "lucide-react";
import { DefenceMaterial } from "@/lib/presentation/types";

interface DefencePlaybookProps {
  defence: DefenceMaterial;
  onInspectFunction: (fnName: string) => void;
}

export default function DefencePlaybook({
  defence,
  onInspectFunction,
}: DefencePlaybookProps) {
  const [tab, setTab] = useState<"demo" | "invalid" | "qa" | "rehearsal">("demo");
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [qaCategory, setQaCategory] = useState<string>("all");
  const [openQaId, setOpenQaId] = useState<string | null>(
    defence.qaItems[0]?.id ?? null
  );

  const toggleStep = (num: number) => {
    setDoneSteps((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num]
    );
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

  return (
    <div className="space-y-4">
      {/* Sub-tabs */}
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

        <Link
          href="/demo"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
        >
          <span>Открыть веб-демо для репетиции</span>
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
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
                        {step.titleRu}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-4 text-xs text-slate-300 leading-relaxed">
                    {step.expectedResultRu}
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
                  {item.scenarioRu}
                </div>
                <div className="lg:col-span-5 font-mono text-rose-300 bg-rose-950/30 border border-rose-500/30 rounded px-2.5 py-1.5">
                  &quot;{item.expectedError}&quot;
                </div>
                <div className="lg:col-span-2 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      onInspectFunction(item.checkedBy.split("/")[0].trim())
                    }
                    className="font-mono text-sky-300 hover:text-sky-200 underline underline-offset-2 cursor-pointer"
                  >
                    {item.checkedBy}
                  </button>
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
                        {qa.questionRu}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0 hidden sm:inline">
                      {qa.categoryTitleRu}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-slate-800/80 space-y-2.5">
                      <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                        {qa.answerRu}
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
              <p className="text-sm text-slate-300 leading-relaxed">{card.scriptRu}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
