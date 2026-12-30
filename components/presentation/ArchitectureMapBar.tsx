"use client";

import React from "react";
import { ChevronDown, ChevronUp, Compass, Layers, Map as MapIcon, RotateCcw } from "lucide-react";

export type CameraPresetId = "iso" | "side" | "top" | "core";

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { labelRu: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { labelRu: "Изометрия", pos: [7.6, 6.4, 11.4], target: [0, 1.55, 0] },
  side: { labelRu: "Срез слоёв", pos: [0.0, 2.5, 12.6], target: [0, 1.55, 0] },
  top: { labelRu: "Вид сверху", pos: [0.0, 13.8, 2.6], target: [0, 1.1, 0] },
  core: { labelRu: "Фокус: Ядро", pos: [-4.6, 3.6, 7.6], target: [-0.6, 1.0, 0.1] },
};

interface BarProps {
  dockOpen: boolean;
  onToggle: () => void;
  activePreset?: CameraPresetId;
  onPreset?: (preset: CameraPresetId) => void;
  explode?: number;
  onExplode?: (value: number) => void;
  onReset?: () => void;
  mode?: "2d" | "3d";
  selectedModuleId?: string;
  trace?: boolean;
  part?: "header" | "body";
}

export default function ArchitectureMapBar({
  dockOpen,
  onToggle,
  activePreset = "iso",
  onPreset = () => {},
  explode = 0.25,
  onExplode = () => {},
  onReset = () => {},
  mode = "3d",
  selectedModuleId,
  trace = false,
}: BarProps) {
  const toggleLabel = (
    <>
      <span>{dockOpen ? "Свернуть" : "Развернуть"}</span>
      {dockOpen ? (
        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
      )}
    </>
  );

  if (mode === "2d") {
    return (
      <div data-map-bar="2d" className="w-full rounded-lg border border-slate-700/80 bg-[#0F172A]">
        <div className="relative">
          <div className="invisible" aria-hidden="true" inert>
            <ArchitectureMapBarInner part="header" dockOpen={dockOpen} onToggle={onToggle} />
          </div>
          <div className="absolute inset-0 flex items-center justify-between gap-2 px-3 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <MapIcon className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-medium text-slate-200 shrink-0">2D-чертёж</span>
                {(dockOpen ? selectedModuleId : true) && (
                  <span className="text-slate-400 truncate max-w-full">
                    {dockOpen ? selectedModuleId : "Клик по модулю: выбор"}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={dockOpen}
              className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer shrink-0"
            >
              {toggleLabel}
            </button>
          </div>
        </div>
        {dockOpen && (
          <div className="relative">
            <div className="invisible" aria-hidden="true" inert>
              <ArchitectureMapBarInner part="body" dockOpen={dockOpen} onToggle={onToggle} />
            </div>
            <div className="absolute inset-0 flex flex-wrap content-center items-center justify-between gap-x-4 gap-y-2 px-3 py-2 text-xs text-slate-300">
              <p>
                {trace
                  ? "Выберите шаг или модуль на схеме, чтобы проследить вызовы."
                  : "Кликните по модулю на схеме, чтобы увидеть его связи и функции."}
              </p>
              <span className="text-slate-400">4 яруса · 10 файлов</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-map-bar="3d" className="w-full rounded-lg border border-slate-700/80 bg-[#0F172A]">
      <ArchitectureMapBarInner
        dockOpen={dockOpen}
        onToggle={onToggle}
        activePreset={activePreset}
        onPreset={onPreset}
        explode={explode}
        onExplode={onExplode}
        onReset={onReset}
      />
    </div>
  );
}

function ArchitectureMapBarInner({
  dockOpen,
  onToggle,
  activePreset = "iso",
  onPreset = () => {},
  explode = 0.25,
  onExplode = () => {},
  onReset = () => {},
  part,
}: BarProps) {
  return (
    <>
      {part !== "body" && (
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 ${dockOpen ? "border-b border-slate-800/80" : ""}`}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-200">
            <Compass className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span>Управление 3D-картой</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">Высота блока = LOC</span>
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={dockOpen}
            className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <span>{dockOpen ? "Свернуть" : "Развернуть"}</span>
            {dockOpen ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {dockOpen && part !== "header" && (
        <div className="px-3 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((presetKey) => {
              const active = activePreset === presetKey;
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onPreset(presetKey)}
                  aria-pressed={active}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer ${active ? "bg-sky-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"}`}
                >
                  {CAMERA_PRESETS[presetKey].labelRu}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onReset}
              title="Сбросить вид"
              aria-label="Сбросить вид"
              className="p-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <label className="flex max-w-full min-w-0 items-center gap-2.5 text-xs text-slate-300">
            <Layers className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Разнесение слоёв</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explode}
              onChange={(e) => onExplode(Number(e.target.value))}
              className="w-24 min-w-0 accent-sky-400 cursor-pointer"
            />
            <span className="font-mono tabular-nums text-sky-300 w-9 text-right">
              {Math.round(explode * 100)}%
            </span>
          </label>
        </div>
      )}
    </>
  );
}

export const MapLoadingDockContext = React.createContext<boolean | null>(null);

export function ArchitectureMapLoading({
  heightClass,
  message,
  defaultDockOpen = true,
  blueprint = false,
}: {
  heightClass: string;
  message: string;
  defaultDockOpen?: boolean;
  blueprint?: boolean;
}) {
  const current = React.useContext(MapLoadingDockContext);
  const open = current ?? defaultDockOpen;
  return (
    <div data-map-loading className="w-full space-y-3">
      <div
        className={`${heightClass} w-full rounded-xl border border-slate-700/80 bg-[#0B1120] flex items-center justify-center text-xs text-slate-400 ${blueprint ? "blueprint-subgrid" : ""}`}
      >
        {message}
      </div>
      <div className="relative rounded-lg" aria-hidden="true" inert>
        <div className="invisible">
          <ArchitectureMapBar dockOpen={open} onToggle={() => {}} />
        </div>
        <div className="absolute inset-0 rounded-lg border border-slate-700/80 bg-[#0F172A]" />
      </div>
    </div>
  );
}
