"use client";

import React, { useState } from "react";
import ArchitectureMapBar from "./ArchitectureMapBar";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";

export interface CallFlowTraceOverlay {
  activeModuleId: string;
  visitedModuleIds: string[];
  activeEdge: { from: string; to: string } | null;
  visitedEdges: { from: string; to: string }[];
  stepLabelRu?: string;
}

interface ArchitectureMap2DProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
  trace?: CallFlowTraceOverlay;
  heightClass?: string;
  dockOpen?: boolean;
  onDockOpenChange?: (open: boolean) => void;
}

const NODE_W = 172;
const NODE_H = 72;

// Generous non-overlapping vertical layout in 960x582 viewBox:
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

function computeEdgePath(
  pFrom: [number, number],
  pTo: [number, number],
  curveOffset = 0
): string {
  const sameRow = Math.abs(pFrom[1] - pTo[1]) < 5;
  if (sameRow) {
    const dir = pTo[0] > pFrom[0] ? 1 : -1;
    const x1 = pFrom[0] + dir * (NODE_W / 2);
    const y1 = pFrom[1];
    const x2 = pTo[0] - dir * (NODE_W / 2);
    const y2 = pTo[1];
    if (curveOffset !== 0) {
      return `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${y1 + curveOffset}, ${x2} ${y2}`;
    }
    return `M ${x1} ${y1} L ${x2} ${y2}`;
  }
  const goingDown = pTo[1] > pFrom[1];
  const x1 = pFrom[0];
  const y1 = pFrom[1] + (goingDown ? NODE_H / 2 : -NODE_H / 2);
  const x2 = pTo[0];
  const y2 = pTo[1] + (goingDown ? -NODE_H / 2 : NODE_H / 2);
  const midY = (y1 + y2) / 2;
  const cx1 = x1 + curveOffset;
  const cx2 = x2 + curveOffset;
  return `M ${x1} ${y1} C ${cx1} ${midY}, ${cx2} ${midY}, ${x2} ${y2}`;
}

export default function ArchitectureMap2D({
  selectedModuleId,
  onSelectModule,
  trace,
  dockOpen: controlledDockOpen,
  onDockOpenChange,
  heightClass = "h-[clamp(340px,56svh,500px)] sm:h-[clamp(480px,70vh,820px)]",
}: ArchitectureMap2DProps) {
  const [localDockOpen, setLocalDockOpen] = useState(!trace);
  const dockOpen = controlledDockOpen ?? localDockOpen;
  const modById = new Map(ARCHITECTURE_MODULES.map((m) => [m.id, m]));
  const activeId = trace ? trace.activeModuleId : selectedModuleId;
  const visitedSet = new Set(trace?.visitedModuleIds ?? []);
  const selectedMod = modById.get(activeId);
  const outgoingDeps = new Set(selectedMod?.dependencies ?? []);
  const incomingDeps = new Set(
    ARCHITECTURE_MODULES.filter((m) => m.dependencies.includes(activeId)).map((m) => m.id)
  );

  const staticEdges: {
    key: string;
    d: string;
    state: "out" | "in" | "idle";
  }[] = [];

  for (const mod of ARCHITECTURE_MODULES) {
    const pFrom = NODE_COORDS_2D[mod.id] ?? mod.pos2D;
    for (const depId of mod.dependencies) {
      const target = modById.get(depId);
      if (!target) continue;
      const pTo = NODE_COORDS_2D[depId] ?? target.pos2D;
      const state: "out" | "in" | "idle" = trace
        ? "idle"
        : mod.id === selectedModuleId
          ? "out"
          : depId === selectedModuleId
            ? "in"
            : "idle";

      staticEdges.push({
        key: `${mod.id}->${depId}`,
        d: computeEdgePath(pFrom, pTo),
        state,
      });
    }
  }

  // Dynamic call-flow trace edges when synced with Slide 4
  const traceEdgePaths: {
    key: string;
    d: string;
    active: boolean;
  }[] = [];

  if (trace) {
    const seen = new Set<string>();
    for (const edge of trace.visitedEdges) {
      if (edge.from === edge.to) continue;
      const k = `${edge.from}->${edge.to}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const pFrom = NODE_COORDS_2D[edge.from];
      const pTo = NODE_COORDS_2D[edge.to];
      if (!pFrom || !pTo) continue;
      const isSameAsActive =
        trace.activeEdge &&
        trace.activeEdge.from === edge.from &&
        trace.activeEdge.to === edge.to;
      if (isSameAsActive) continue;
      traceEdgePaths.push({
        key: `visited-${k}`,
        d: computeEdgePath(pFrom, pTo, -22),
        active: false,
      });
    }
    if (trace.activeEdge && trace.activeEdge.from !== trace.activeEdge.to) {
      const pFrom = NODE_COORDS_2D[trace.activeEdge.from];
      const pTo = NODE_COORDS_2D[trace.activeEdge.to];
      if (pFrom && pTo) {
        traceEdgePaths.push({
          key: `active-${trace.activeEdge.from}->${trace.activeEdge.to}`,
          d: computeEdgePath(pFrom, pTo, 24),
          active: true,
        });
      }
    }
  }

  return (
    <div data-map="2d" className="w-full space-y-3">
      <div
        className={`${heightClass} w-full rounded-xl border border-slate-700/70 bg-[#0B1120] blueprint-subgrid overflow-hidden flex flex-col`}
      >
        <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 text-xs">
          {trace ? (
            <>
              <span className="text-slate-200 font-medium truncate">
                {trace.stepLabelRu ?? "Трасса вызовов в реальном времени"}
              </span>
              <div className="flex items-center gap-3 text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" /> Активный модуль
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" /> Пройдено
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="text-slate-300">
                2D-чертёж зависимостей ·{" "}
                <span className="text-emerald-300 font-medium">src/core не зависит от src/gui</span>
              </span>
              <div className="flex items-center gap-4 text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Зависит от (вниз)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Вызывается из (сверху)
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex-1 min-h-0 p-2 flex items-center justify-center">
          <svg
            viewBox="0 0 960 582"
            className="architecture-map-2d w-full h-full"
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
                data-print="band"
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

            {/* Static dependency edges */}
            {staticEdges
              .sort((a, b) => (a.state === "idle" ? -1 : 1) - (b.state === "idle" ? -1 : 1))
              .map((e) => {
                const stroke =
                  e.state === "out"
                    ? "#38BDF8"
                    : e.state === "in"
                      ? "#10B981"
                      : "#334155";
                const width = e.state === "idle" ? 1.2 : 2.4;
                const opacity = trace ? 0.16 : e.state === "idle" ? 0.34 : 0.95;
                const marker =
                  e.state === "out"
                    ? "url(#arrow-out)"
                    : e.state === "in"
                      ? "url(#arrow-in)"
                      : "url(#arrow-idle)";
                return (
                  <path
                    key={e.key}
                    d={e.d}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={width}
                    strokeOpacity={opacity}
                    markerEnd={marker}
                    data-print="edge"
                  />
                );
              })}

            {/* Dynamic call-flow trace edges */}
            {traceEdgePaths.map((te) => (
              <path
                key={te.key}
                d={te.d}
                fill="none"
                stroke={te.active ? "#38BDF8" : "#10B981"}
                strokeWidth={te.active ? 3.2 : 2.2}
                strokeOpacity={te.active ? 1 : 0.8}
                strokeDasharray={te.active ? "7 4" : undefined}
                data-print="edge"
                markerEnd={te.active ? "url(#arrow-out)" : "url(#arrow-in)"}
              />
            ))}

            {/* Tier header labels rendered ABOVE edges with clean dark backing so arrows never obscure text */}
            {TIER_BANDS.map((band) => (
              <g key={`lbl-${band.label}`}>
                <rect
                  data-print="tier-label"
                  x={30}
                  y={band.y + 8}
                  width={Math.min(540, band.label.length * 7.8 + 24)}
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
              const isSelected = mod.id === activeId;
              const isVisited = trace ? visitedSet.has(mod.id) && !isSelected : false;
              const isOut = !trace && outgoingDeps.has(mod.id);
              const isIn = !trace && incomingDeps.has(mod.id);
              const isDimmed = Boolean(trace && !isSelected && !isVisited);
              const [cx, cy] = NODE_COORDS_2D[mod.id] ?? mod.pos2D;
              const x = cx - NODE_W / 2;
              const y = cy - NODE_H / 2;

              return (
                <g
                  key={mod.id}
                  onClick={() => onSelectModule(mod.id)}
                  className="cursor-pointer"
                  opacity={isDimmed ? 0.48 : 1}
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
                    data-print={isSelected ? "selected" : isVisited ? "visited" : "node"}
                    x={x}
                    y={y}
                    width={NODE_W}
                    height={NODE_H}
                    rx={8}
                    fill={
                      isSelected
                        ? "#0C2D48"
                        : isVisited
                          ? "#0D2926"
                          : "#111C33"
                    }
                    stroke={
                      isSelected
                        ? "#38BDF8"
                        : isVisited
                          ? "#10B981"
                          : isOut
                            ? "#38BDF8"
                            : isIn
                              ? "#10B981"
                              : "#334155"
                    }
                    strokeWidth={isSelected ? 2.8 : isVisited || isOut || isIn ? 1.8 : 1.1}
                  />
                  <rect
                    x={x + 1}
                    y={y + 1}
                    width={NODE_W - 2}
                    height={5}
                    rx={2}
                    fill={isSelected ? "#38BDF8" : isVisited ? "#10B981" : meta.colorHex}
                    fillOpacity={isSelected ? 1 : 0.78}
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
                    {mod.functionCount > 0
                      ? `${mod.linesOfCode} строк · ${mod.functionCount} ф-й`
                      : `${mod.linesOfCode} строк · заголовок`}
                  </text>
                  <text
                    x={cx}
                    y={y + 63}
                    textAnchor="middle"
                    fill={isSelected ? "#7DD3FC" : isVisited ? "#6EE7B7" : meta.colorHex}
                    fontSize={10}
                    fontWeight={600}
                  >
                    {isSelected && trace
                      ? "● АКТИВНЫЙ ШАГ"
                      : isVisited
                        ? "✓ ПРОЙДЕНО"
                        : meta.shortRu}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
      <ArchitectureMapBar
        mode="2d"
        dockOpen={dockOpen}
        onToggle={() => {
          if (onDockOpenChange) onDockOpenChange(!dockOpen);
          else setLocalDockOpen(!dockOpen);
        }}
        selectedModuleId={activeId}
        trace={Boolean(trace)}
      />
    </div>
  );
}
