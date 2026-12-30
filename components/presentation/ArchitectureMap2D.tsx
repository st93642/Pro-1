"use client";

import React from "react";
import { ARCHITECTURE_MODULES, LAYER_META } from "@/lib/presentation/architectureData";

interface ArchitectureMap2DProps {
  selectedModuleId: string;
  onSelectModule: (id: string) => void;
}

const NODE_W = 166;
const NODE_H = 74;

const TIER_BANDS = [
  { y: 34, h: 108, label: "ЯРУС 1 · GUI (Dear ImGui + GLFW + OpenGL 3)", stroke: "#38BDF8" },
  { y: 158, h: 98, label: "ЯРУС 2 · МОСТ ИНТЕРФЕЙСА (AppState)", stroke: "#818CF8" },
  { y: 270, h: 108, label: "ЯРУС 3 · ЯДРО (library) И ДИСКОВЫЙ СЛОЙ (fileStorage)", stroke: "#10B981" },
  { y: 404, h: 108, label: "ЯРУС 4 · УТИЛИТЫ (textUtils) И ФУНДАМЕНТ ТИПОВ (dataTypes.h)", stroke: "#2DD4BF" },
];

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

  // Build dependency edges
  const edges: {
    key: string;
    from: string;
    to: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    state: "out" | "in" | "idle";
  }[] = [];

  for (const mod of ARCHITECTURE_MODULES) {
    for (const depId of mod.dependencies) {
      const target = modById.get(depId);
      if (!target) continue;
      const state =
        mod.id === selectedModuleId
          ? "out"
          : depId === selectedModuleId
            ? "in"
            : "idle";
      edges.push({
        key: `${mod.id}->${depId}`,
        from: mod.id,
        to: depId,
        x1: mod.pos2D[0],
        y1: mod.pos2D[1] + NODE_H / 2,
        x2: target.pos2D[0],
        y2: target.pos2D[1] - NODE_H / 2,
        state,
      });
    }
  }

  return (
    <div className="h-[520px] w-full rounded-xl border border-slate-700/70 bg-[#0B1120] blueprint-subgrid overflow-hidden flex flex-col">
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
          viewBox="0 0 960 540"
          className="w-full h-full max-h-[470px]"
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

          {/* Architectural tier zones */}
          {TIER_BANDS.map((band) => (
            <g key={band.label}>
              <rect
                x={24}
                y={band.y}
                width={912}
                height={band.h}
                rx={10}
                fill="#0F172A"
                fillOpacity={0.55}
                stroke={band.stroke}
                strokeOpacity={0.22}
                strokeDasharray="5 5"
              />
              <text
                x={38}
                y={band.y + 16}
                fill="#94A3B8"
                fontSize={10}
                fontWeight={600}
                letterSpacing="0.06em"
              >
                {band.label}
              </text>
            </g>
          ))}

          {/* Dependency edges (idle first, active on top) */}
          {edges
            .sort((a, b) => (a.state === "idle" ? -1 : 1) - (b.state === "idle" ? -1 : 1))
            .map((e) => {
              const midY = (e.y1 + e.y2) / 2;
              const d = `M ${e.x1} ${e.y1} C ${e.x1} ${midY}, ${e.x2} ${midY}, ${e.x2} ${e.y2}`;
              const stroke =
                e.state === "out"
                  ? "#38BDF8"
                  : e.state === "in"
                    ? "#10B981"
                    : "#334155";
              const width = e.state === "idle" ? 1.2 : 2.3;
              const opacity = e.state === "idle" ? 0.35 : 0.95;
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

          {/* Module boxes */}
          {ARCHITECTURE_MODULES.map((mod) => {
            const meta = LAYER_META[mod.layer];
            const isSelected = mod.id === selectedModuleId;
            const isOut = outgoingDeps.has(mod.id);
            const isIn = incomingDeps.has(mod.id);
            const x = mod.pos2D[0] - NODE_W / 2;
            const y = mod.pos2D[1] - NODE_H / 2;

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
                {/* Top accent line */}
                <rect
                  x={x + 1}
                  y={y + 1}
                  width={NODE_W - 2}
                  height={5}
                  rx={2}
                  fill={meta.colorHex}
                  fillOpacity={isSelected ? 1 : 0.7}
                />
                <text
                  x={mod.pos2D[0]}
                  y={y + 30}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize={13.5}
                  fontWeight={600}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {mod.shortName}
                </text>
                <text
                  x={mod.pos2D[0]}
                  y={y + 49}
                  textAnchor="middle"
                  fill="#94A3B8"
                  fontSize={11}
                >
                  {mod.linesOfCode} строк · {mod.functionCount} ф-й
                </text>
                <text
                  x={mod.pos2D[0]}
                  y={y + 64}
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
