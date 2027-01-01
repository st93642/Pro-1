"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { ArchitectureMapLoading, MapLoadingDockContext } from "./ArchitectureMapBar";
import {
  ArrowRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Code2,
  GitCommitHorizontal,
  Network,
} from "lucide-react";
import { CALL_FLOW_SCENARIOS, LAYER_META } from "@/lib/presentation/architectureData";
import ArchitectureMap2D, { CallFlowTraceOverlay } from "./ArchitectureMap2D";

const ArchitectureMap3D = dynamic(() => import("./ArchitectureMap3D"), {
  ssr: false,
  loading: () => (
    <ArchitectureMapLoading
      heightClass="h-[clamp(320px,52svh,460px)] sm:h-[clamp(420px,60vh,680px)]"
      message="Загрузка синхронизированной 3D-сцены…"
      blueprint
      defaultDockOpen={false}
    />
  ),
});

interface CallFlowExplorerProps {
  onInspectFunction: (fnName: string) => void;
  requestedScenarioId?: string | null;
  onClearRequestedScenario?: () => void;
}

function fileToModuleId(filePath: string): string {
  return filePath.split("/").pop() ?? filePath;
}

export default function CallFlowExplorer({
  onInspectFunction,
  requestedScenarioId,
  onClearRequestedScenario,
}: CallFlowExplorerProps) {
  const [scenarioId, setScenarioId] = useState<string>(CALL_FLOW_SCENARIOS[0].id);
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [mapMode, setMapMode] = useState<"2d" | "3d">("2d");
  const [dockOpen, setDockOpen] = useState(false);

  useEffect(() => {
    if (!requestedScenarioId) return;
    const found = CALL_FLOW_SCENARIOS.find((s) => s.id === requestedScenarioId);
    if (found) {
      setScenarioId(found.id);
      setStepIdx(0);
    }
    onClearRequestedScenario?.();
  }, [requestedScenarioId, onClearRequestedScenario]);

  const scenario =
    CALL_FLOW_SCENARIOS.find((s) => s.id === scenarioId) ?? CALL_FLOW_SCENARIOS[0];
  const activeStep = scenario.steps[stepIdx] ?? scenario.steps[0];
  const activeLayer = LAYER_META[activeStep.layer];

  const traceOverlay = useMemo<CallFlowTraceOverlay>(() => {
    const stepModuleIds = scenario.steps.map((s) => fileToModuleId(s.file));
    const activeModuleId = stepModuleIds[stepIdx] ?? stepModuleIds[0];
    const visitedModuleIds = Array.from(new Set(stepModuleIds.slice(0, stepIdx + 1)));
    const visitedEdges: { from: string; to: string }[] = [];
    for (let i = 1; i <= stepIdx; i++) {
      const from = stepModuleIds[i - 1];
      const to = stepModuleIds[i];
      if (from && to && from !== to) {
        visitedEdges.push({ from, to });
      }
    }
    const prevModule = stepIdx > 0 ? stepModuleIds[stepIdx - 1] : null;
    const activeEdge =
      prevModule && prevModule !== activeModuleId
        ? { from: prevModule, to: activeModuleId }
        : visitedEdges.length > 0
          ? visitedEdges[visitedEdges.length - 1]
          : null;

    return {
      activeModuleId,
      visitedModuleIds,
      activeEdge,
      visitedEdges,
      stepLabelRu: `Шаг ${activeStep.stepNumber}: ${activeStep.functionName}() · ${activeModuleId}`,
    };
  }, [scenario, stepIdx, activeStep]);

  const handleSelectScenario = (id: string) => {
    setScenarioId(id);
    setStepIdx(0);
  };

  const handleMapModuleClick = (moduleId: string) => {
    // If clicked module participates in the current scenario, jump to its step
    const matchIndex = scenario.steps.findIndex(
      (s, i) => fileToModuleId(s.file) === moduleId && i !== stepIdx
    );
    if (matchIndex >= 0) {
      setStepIdx(matchIndex);
      return;
    }
    const anyIndex = scenario.steps.findIndex((s) => fileToModuleId(s.file) === moduleId);
    if (anyIndex >= 0) {
      setStepIdx(anyIndex);
    }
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

      {/* Two-Zone Educational Sandbox: Pipeline + Synchronized 2D/3D Architecture Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Zone 1 (Left 7 cols): Call Flow Pipeline & Active Step Inspector */}
        <div className="xl:col-span-7 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div className="min-w-0 sm:flex-1">
              <h3 className="text-lg font-bold text-slate-50">{scenario.titleRu}</h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                {scenario.summaryRu}
              </p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {scenario.steps.map((st, idx) => {
              const isActive = idx === stepIdx;
              const isPassed = idx < stepIdx;
              const meta = LAYER_META[st.layer];

              return (
                <button
                  key={`${scenario.id}-${st.stepNumber}`}
                  type="button"
                  onClick={() => setStepIdx(idx)}
                  className={`text-left rounded-lg border p-3 transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                    isActive
                      ? "bg-[#0B1120] border-sky-400 ring-1 ring-sky-400/60"
                      : isPassed
                        ? "bg-slate-900/60 border-emerald-500/40"
                        : "bg-slate-900/40 border-slate-800 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono text-slate-400 tabular-nums inline-flex items-center gap-1">
                      <span>Шаг 0{st.stepNumber}</span>
                      {idx < scenario.steps.length - 1 && (
                        <ArrowRight
                          className={`w-3 h-3 ${isPassed ? "text-emerald-400" : "text-slate-600"}`}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className={`font-semibold ${meta.textClass}`}>
                      {meta.shortRu}
                    </span>
                  </div>
                  <div className="font-mono text-xs font-bold text-slate-100 break-words">
                    {st.functionName}()
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug">
                    {st.titleRu}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active step deep-dive inspector */}
          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-semibold ${activeLayer.textClass}`}>
                  {activeLayer.labelRu}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-300">{activeStep.file}</span>
              </div>
              <button
                type="button"
                onClick={() => onInspectFunction(activeStep.functionName)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/15 border border-sky-400/50 text-sky-200 hover:bg-sky-500/25 text-xs font-mono font-semibold transition-colors cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{activeStep.functionName}() в справочнике</span>
              </button>
            </div>

            <h4 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <GitCommitHorizontal className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
              <span>
                Шаг {activeStep.stepNumber}: {activeStep.titleRu}
              </span>
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed">{activeStep.detailRu}</p>

            <div className="rounded-md bg-[#111C33] border border-slate-800 px-3.5 py-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                Состояние данных после шага
              </div>
              <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                {activeStep.dataStateRu}
              </p>
            </div>
          </div>
        </div>

        {/* Zone 2 (Right 5 cols): Synchronized Live 2D / 3D Architecture Map */}
        <div className="xl:col-span-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-300 font-medium">
              Синхронизация с картой модулей
            </div>
            <div className="inline-flex items-center rounded-lg border border-slate-700/80 bg-[#111C33] p-0.5">
              <button
                type="button"
                onClick={() => setMapMode("2d")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mapMode === "2d"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Network className="w-3.5 h-3.5" aria-hidden="true" />
                <span>2D Чертёж</span>
              </button>
              <button
                type="button"
                onClick={() => setMapMode("3d")}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  mapMode === "3d"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Box className="w-3.5 h-3.5" aria-hidden="true" />
                <span>3D Карта</span>
              </button>
            </div>
          </div>

          {mapMode === "2d" ? (
            <ArchitectureMap2D
              dockOpen={dockOpen}
              onDockOpenChange={setDockOpen}
              selectedModuleId={traceOverlay.activeModuleId}
              onSelectModule={handleMapModuleClick}
              trace={traceOverlay}
              heightClass="h-[clamp(320px,52svh,460px)] sm:h-[clamp(420px,60vh,680px)]"
            />
          ) : (
            <MapLoadingDockContext.Provider value={dockOpen}>
              <ArchitectureMap3D
                dockOpen={dockOpen}
                onDockOpenChange={setDockOpen}
                selectedModuleId={traceOverlay.activeModuleId}
                onSelectModule={handleMapModuleClick}
                onFallbackTo2D={() => setMapMode("2d")}
                trace={traceOverlay}
                heightClass="h-[clamp(320px,52svh,460px)] sm:h-[clamp(420px,60vh,680px)]"
              />
            </MapLoadingDockContext.Provider>
          )}

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Кликайте по шагам слева или по подсвеченным модулям на схеме, чтобы проследить путь вызовов между <span className="font-mono text-slate-200">src/gui</span>, <span className="font-mono text-slate-200">src/core/library</span> и <span className="font-mono text-slate-200">fileStorage</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
