"use client";

import React, { useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Code2, GitCommitHorizontal } from "lucide-react";
import { CALL_FLOW_SCENARIOS, LAYER_META } from "@/lib/presentation/architectureData";

interface CallFlowExplorerProps {
  onInspectFunction: (fnName: string) => void;
}

export default function CallFlowExplorer({
  onInspectFunction,
}: CallFlowExplorerProps) {
  const [scenarioId, setScenarioId] = useState<string>(CALL_FLOW_SCENARIOS[0].id);
  const [stepIdx, setStepIdx] = useState<number>(0);

  const scenario =
    CALL_FLOW_SCENARIOS.find((s) => s.id === scenarioId) ?? CALL_FLOW_SCENARIOS[0];
  const activeStep = scenario.steps[stepIdx] ?? scenario.steps[0];
  const activeLayer = LAYER_META[activeStep.layer];

  const handleSelectScenario = (id: string) => {
    setScenarioId(id);
    setStepIdx(0);
  };

  return (
    <div className="space-y-4">
      {/* 6 scenario selector tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {CALL_FLOW_SCENARIOS.map((sc) => {
          const active = sc.id === scenario.id;
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc.id)}
              className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? "bg-sky-500/15 border-sky-400 text-slate-50"
                  : "bg-[#111C33] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white"
              }`}
            >
              <div className="text-sm font-semibold">{sc.titleRu}</div>
              <div className="text-xs text-slate-400 mt-0.5 truncate">{sc.triggerRu}</div>
            </button>
          );
        })}
      </div>

      {/* Main flow diagram stage */}
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-50">{scenario.titleRu}</h3>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">{scenario.summaryRu}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Назад</span>
            </button>
            <span className="font-mono text-xs text-slate-400 tabular-nums px-1">
              Шаг {stepIdx + 1} / {scenario.steps.length}
            </span>
            <button
              type="button"
              disabled={stepIdx === scenario.steps.length - 1}
              onClick={() =>
                setStepIdx((i) => Math.min(scenario.steps.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-40 text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Далее</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Visual pipeline nodes */}
        <div className="flex flex-col lg:flex-row items-stretch gap-2">
          {scenario.steps.map((st, idx) => {
            const isActive = idx === stepIdx;
            const isPassed = idx < stepIdx;
            const meta = LAYER_META[st.layer];

            return (
              <React.Fragment key={`${scenario.id}-${st.stepNumber}`}>
                <button
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`flex-1 text-left rounded-lg border p-3 transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#0B1120] border-sky-400 ring-1 ring-sky-400/60"
                      : isPassed
                        ? "bg-slate-900/60 border-emerald-500/40"
                        : "bg-slate-900/40 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-slate-400 tabular-nums">
                      0{st.stepNumber}
                    </span>
                    <span className={`font-semibold ${meta.textClass}`}>
                      {meta.shortRu}
                    </span>
                  </div>
                  <div className="font-mono text-xs font-semibold text-slate-100 mt-1.5 truncate">
                    {st.functionName}()
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {st.titleRu}
                  </div>
                </button>
                {idx < scenario.steps.length - 1 && (
                  <div className="hidden lg:flex items-center justify-center text-slate-600 shrink-0">
                    <ArrowRight
                      className={`w-4 h-4 ${isPassed ? "text-emerald-400" : "text-slate-600"}`}
                      aria-hidden="true"
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Active step deep-dive inspector */}
        <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-semibold ${activeLayer.textClass}`}>
                {activeLayer.labelRu}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono text-slate-400">{activeStep.file}</span>
            </div>
            <h4 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>
                Шаг {activeStep.stepNumber}: {activeStep.titleRu}
              </span>
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">{activeStep.detailRu}</p>
          </div>

          <div className="lg:col-span-4 rounded-lg bg-[#111C33] border border-slate-800 p-3.5 space-y-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Состояние данных после шага
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {activeStep.dataStateRu}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onInspectFunction(activeStep.functionName)}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-sky-500/15 border border-sky-400/50 text-sky-200 hover:bg-sky-500/25 text-xs font-mono font-semibold transition-colors cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Открыть {activeStep.functionName}() в справочнике</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
