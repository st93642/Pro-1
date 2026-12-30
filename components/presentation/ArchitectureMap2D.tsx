"use client";

import React from "react";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";

interface ArchitectureMap2DProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
}

const NODE_W = 172;
const NODE_H = 72;

// Generous non-overlapping vertical layout in 960x580 viewBox:
// Each band has 17px+ clear headroom below the label before the node top border begins.
const TIER_BANDS = [
  { y: 16, h: 126, nodeY: 94, label: "ЯРУС 1 · GUI (Dear ImGui + GLFW + OpenGL 3)", stroke: "#38BDF8" },
  { y: 158, h: 126, nodeY: 236, label: "ЯРУС 2 · МОСТ ИНТЕРФЕЙСА (AppState)", stroke: "#818CF8" },
  { y: 300, h: 126, nodeY: 378, label: "ЯРУС 3 · ЯДРО (library) И ДИСКОВЫЙ СЛОЙ (fileStorage)", stroke: "#10B981" },
  { y: 442, h: 126, nodeY: 520, label: "ЯРУС 4 · УТИЛИТЫ (textUtils) И ФУНДАМЕНТ ТИПОВ (dataTypes.h)", stroke: "#2DD4BF" },
];

const NODE_COORDS_2D: Record<string, [number, number]> = {
  "guiMain.cpp": [285, 94],
  "guiRecords.cpp": [675, 94],
  "guiApp.h": [480, 236],
  "library.h": [140, 378],
  "library.cpp": [366, 378],
  "fileStorage.h": [592, 378],
  "fileStorage.cpp": [818, 378],
  "textUtils.h": [205, 520],
  "textUtils.cpp": [480, 520],
  "dataTypes.h": [755, 520],
};

export default function ArchitectureMap2D({
  selectedModuleId,
  onSelectModule,
}: ArchitectureMap2DProps) {
  const modById = new Map(ARCHITECTURE_MODULES.map((m) => [m.id, m]));
  const selectedMod = modById.get(selectedModuleId);
  const outgoingDeps = new Set(selectedMod?.dependencies ?? []);
  const incomingDeps = new Set(
    ARCHITECTURE_MODULES.filter((m) => m.dependencies.includes(selectedModuleId)).map((m) => m.id)
  );

  const edges: {
    key: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    sameRow: boolean;
    state: "out" | "in" | "idle";
  }[] = [];

  for (const mod of ARCHITECTURE_MODULES) {
    const pFrom = NODE_COORDS_2D[mod.id] ?? mod.pos2D;
    for (const depId of mod.dependencies) {
      const target = modById.get(depId);
      if (!target) continue;
      const pTo = NODE_COORDS_2D[depId] ?? target.pos2D;
      const sameRow = Math.abs(pFrom[1] - pTo[1]) < 5;
      const state =
        mod.id === selectedModuleId
          ? "out"
          : depId === selectedModuleId
            ? "in"
            : "idle";

      edges.push({
        key: `${mod.id}->${depId}`,
        x1: sameRow ? pFrom[0] + (pTo[0] > pFrom[0] ? NODE_W / 2 : -NODE_W / 2) : pFrom[0],
        y1: sameRow ? pFrom[1] : pFrom[1] + NODE_H / 2,
        x2: sameRow ? pTo[0] + (pTo[0] > pFrom[0] ? -NODE_W / 2 : NODE_W / 2) : pTo[0],
        y2: sameRow ? pTo[1] : pTo[1] - NODE_H / 2,
        sameRow,
        state,
      });
    }
  }

  return (
    <div className="h-[540px] w-full rounded-xl border border-slate-700/70 bg-[#0B1120] blueprint-subgrid overflow-hidden flex flex-col">
      <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-300">
          2D-чертёж зависимостей · <span className="text-emerald-300 font-medium">src/core не зависит от src/gui</span>
        </span>
        <div className="flex items-center gap-4 text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Зависит от (вниз)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Вызывается из (сверху)
          </span>
        </div>
      </div>

      <div className="flex-1 min-h-0 p-2 flex items-center justify-center">
        <svg
          viewBox="0 0 960 582"
          className="w-full h-full max-h-[490px]"
          role="img"
          aria-label="2D архитектурная схема модулей Project-1"
        >
          <defs>
            <marker
              id="arrow-out"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" />
            </marker>
            <marker
              id="arrow-in"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10B981" />
            </marker>
            <marker
              id="arrow-idle"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155" />
            </marker>
          </defs>

          {/* Architectural tier frames */}
          {TIER_BANDS.map((band) => (
            <rect
              key={`bg-${band.label}`}
              x={20}
              y={band.y}
              width={920}
              height={band.h}
              rx={10}
              fill="#0F172A"
              fillOpacity={0.58}
              stroke={band.stroke}
              strokeOpacity={0.26}
              strokeDasharray="5 5"
            />
          ))}

          {/* Dependency edges */}
          {edges
            .sort((a, b) => (a.state === "idle" ? -1 : 1) - (b.state === "idle" ? -1 : 1))
            .map((e) => {
              const midY = (e.y1 + e.y2) / 2;
              const d = e.sameRow
                ? `M ${e.x1} ${e.y1} L ${e.x2} ${e.y2}`
                : `M ${e.x1} ${e.y1} C ${e.x1} ${midY}, ${e.x2} ${midY}, ${e.x2} ${e.y2}`;
              const stroke =
                e.state === "out"
                  ? "#38BDF8"
                  : e.state === "in"
                    ? "#10B981"
                    : "#334155";
              const width = e.state === "idle" ? 1.2 : 2.4;
              const opacity = e.state === "idle" ? 0.34 : 0.95;
              const marker =
                e.state === "out"
                  ? "url(#arrow-out)"
                  : e.state === "in"
                    ? "url(#arrow-in)"
                    : "url(#arrow-idle)";
              return (
                <path
                  key={e.key}
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={width}
                  strokeOpacity={opacity}
                  markerEnd={marker}
                />
              );
            })}

          {/* Tier header labels rendered ABOVE edges with clean dark backing so arrows never obscure text */}
          {TIER_BANDS.map((band) => (
            <g key={`lbl-${band.label}`}>
              <rect
                x={30}
                y={band.y + 8}
                width={Math.min(470, band.label.length * 7.2 + 20)}
                height={20}
                rx={4}
                fill="#0B1120"
                fillOpacity={0.92}
              />
              <text
                x={38}
                y={band.y + 22}
                fill="#E2E8F0"
                fontSize={11}
                fontWeight={600}
                letterSpacing="0.04em"
              >
                {band.label}
              </text>
            </g>
          ))}

          {/* Module boxes */}
          {ARCHITECTURE_MODULES.map((mod) => {
            const meta = LAYER_META[mod.layer];
            const isSelected = mod.id === selectedModuleId;
            const isOut = outgoingDeps.has(mod.id);
            const isIn = incomingDeps.has(mod.id);
            const [cx, cy] = NODE_COORDS_2D[mod.id] ?? mod.pos2D;
            const x = cx - NODE_W / 2;
            const y = cy - NODE_H / 2;

            return (
              <g
                key={mod.id}
                onClick={() => onSelectModule(mod.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectModule(mod.id);
                  }
                }}
              >
                <rect
                  x={x}
                  y={y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  fill={isSelected ? "#172554" : "#111C33"}
                  stroke={
                    isSelected
                      ? meta.colorHex
                      : isOut
                        ? "#38BDF8"
                        : isIn
                          ? "#10B981"
                          : "#334155"
                  }
                  strokeWidth={isSelected ? 2.4 : isOut || isIn ? 1.6 : 1.1}
                />
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={NODE_W - 2}
                  height={5}
                  rx={2}
                  fill={meta.colorHex}
                  fillOpacity={isSelected ? 1 : 0.72}
                />
                <text
                  x={cx}
                  y={y + 29}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize={13.5}
                  fontWeight={700}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {mod.shortName}
                </text>
                <text
                  x={cx}
                  y={y + 47}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={11}
                >
                  {mod.linesOfCode} строк · {mod.functionCount} ф-й
                </text>
                <text
                  x={cx}
                  y={y + 63}
                  textAnchor="middle"
                  fill={meta.colorHex}
                  fontSize={10}
                  fontWeight={600}
                >
                  {meta.shortRu}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
