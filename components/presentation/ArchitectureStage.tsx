"use client";

import React, { useMemo, useState } from "react";
import { ArrowRight, Box, Cpu, FileCode2, GitFork, Map as MapIcon } from "lucide-react";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";
import { ParsedFunction } from "@/lib/presentation/types";
import dynamic from "next/dynamic";
import { ArchitectureMapLoading, MapLoadingDockContext } from "./ArchitectureMapBar";

const ArchitectureMap3D = dynamic(() => import("./ArchitectureMap3D"), {
  ssr: false,
  loading: () => (
    <ArchitectureMapLoading
      heightClass="h-[clamp(340px,56svh,500px)] sm:h-[clamp(480px,70vh,820px)]"
      message="Загрузка 3D-карты архитектуры..."
    />
  ),
});
import ArchitectureMap2D from "./ArchitectureMap2D";

interface ArchitectureStageProps {
  functions: ParsedFunction[];
  onInspectFunction: (fnNameOrId: string) => void;
}

export default function ArchitectureStage({
  functions,
  onInspectFunction,
}: ArchitectureStageProps) {
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [dockOpen, setDockOpen] = useState(true);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("library.cpp");

  const selectedMod = useMemo(
    () =>
      ARCHITECTURE_MODULES.find((m) => m.id === selectedModuleId) ??
      ARCHITECTURE_MODULES[4],
    [selectedModuleId]
  );

  const moduleFunctions = useMemo(
    () => functions.filter((f) => f.file === selectedMod.file),
    [functions, selectedMod.file]
  );

  const callers = useMemo(
    () =>
      ARCHITECTURE_MODULES.filter((m) =>
        m.dependencies.includes(selectedMod.id)
      ),
    [selectedMod.id]
  );

  const layerMeta = LAYER_META[selectedMod.layer];

  return (
    <div className="space-y-4">
      {/* Mode bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode("3d")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              viewMode === "3d"
                ? "bg-sky-500 text-slate-950"
                : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white hover:border-slate-500"
            }`}
          >
            <Box className="w-4 h-4" aria-hidden="true" />
            <span>3D Карта слоёв (Three.js)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("2d")}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              viewMode === "2d"
                ? "bg-sky-500 text-slate-950"
                : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white hover:border-slate-500"
            }`}
          >
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            <span>2D Чертёж (SVG)</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span>4 архитектурных яруса</span>
          <span>·</span>
          <span className="tabular-nums">10 исходных файлов</span>
          <span>·</span>
          <span className="text-emerald-300 font-medium">
            Однонаправленная зависимость GUI → Core
          </span>
        </div>
      </div>

      {/* Full-width 3D/2D map, controls, chips and Module Inspector below */}
      <div className="space-y-3">
        <div>
          {viewMode === "3d" ? (
            <MapLoadingDockContext.Provider value={dockOpen}>
              <ArchitectureMap3D
                dockOpen={dockOpen}
                onDockOpenChange={setDockOpen}
                selectedModuleId={selectedModuleId}
                onSelectModule={setSelectedModuleId}
                onFallbackTo2D={() => setViewMode("2d")}
              />
            </MapLoadingDockContext.Provider>
          ) : (
            <ArchitectureMap2D
              dockOpen={dockOpen}
              onDockOpenChange={setDockOpen}
              selectedModuleId={selectedModuleId}
              onSelectModule={setSelectedModuleId}
            />
          )}

          {/* Quick module selector strip */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ARCHITECTURE_MODULES.map((m) => {
              const active = m.id === selectedModuleId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModuleId(m.id)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-500/20 text-sky-200 border border-sky-400/70"
                      : "bg-[#111C33] text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-600"
                  }`}
                >
                  {m.shortName}
                </button>
              );
            })}
          </div>
        </div>

        {/* Module Inspector below the map */}
        <aside className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 grid grid-cols-1 lg:grid-cols-2 gap-x-6 gap-y-4 items-start">
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-semibold ${layerMeta.textClass}`}>
                  {selectedMod.layerLabelRu}
                </span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {selectedMod.linesOfCode} LOC ·{" "}
                  {moduleFunctions.length > 0 ? `${moduleFunctions.length} ф-й` : "заголовок"}
                </span>
              </div>
              <h3 className="mt-1 font-mono text-lg font-bold text-slate-50 flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{selectedMod.file}</span>
              </h3>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                {selectedMod.roleRu}
              </p>
            </div>

            <div className="border-t border-slate-800 pt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
                <span>Ключевые обязанности</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {selectedMod.highlightsRu.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-sky-400 mt-0.5">›</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Dependencies */}
          <div className="space-y-4 lg:border-l lg:border-slate-800 lg:pl-6">
            <div className="border-t border-slate-800 pt-3 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="font-semibold text-slate-400 mb-1.5 flex items-center gap-1">
                  <GitFork className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  <span>Подключает (#include)</span>
                </div>
                {selectedMod.dependencies.length === 0 ? (
                  <span className="text-slate-500">Нет внутренних зависимостей</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedMod.dependencies.map((dep) => (
                      <button
                        key={dep}
                        type="button"
                        onClick={() => setSelectedModuleId(dep)}
                        className="font-mono text-sky-300 hover:text-sky-200 underline decoration-sky-500/40 underline-offset-2 cursor-pointer"
                      >
                        {dep}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="font-semibold text-slate-400 mb-1.5">
                  Используется из
                </div>
                {callers.length === 0 ? (
                  <span className="text-slate-500">Верхний уровень GUI</span>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {callers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedModuleId(c.id)}
                        className="font-mono text-emerald-300 hover:text-emerald-200 underline decoration-emerald-500/40 underline-offset-2 cursor-pointer"
                      >
                        {c.shortName}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Functions inside this file */}
            <div className="border-t border-slate-800 pt-3 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Функции модуля ({moduleFunctions.length})
                </span>
                <span className="text-[11px] text-slate-500">Клик → MANPAGE</span>
              </div>
              {moduleFunctions.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Заголовочный файл содержит объявления структур и прототипы функций (реализации находятся в соответствующем .cpp файле).
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                  {moduleFunctions.map((fn) => (
                    <button
                      key={fn.id}
                      type="button"
                      onClick={() => onInspectFunction(fn.id)}
                      className="w-full text-left px-2.5 py-1.5 rounded-md bg-slate-900/70 hover:bg-slate-800 border border-slate-800/80 hover:border-sky-500/50 transition-colors flex items-center justify-between gap-2 group cursor-pointer"
                    >
                      <span className="font-mono text-xs text-slate-200 group-hover:text-sky-300 truncate">
                        {fn.name}
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-slate-500 group-hover:text-sky-400 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
