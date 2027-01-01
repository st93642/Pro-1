"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Code2,
  FileCode2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { LAYER_META } from "@/lib/presentation/architectureData";
import { FileSummaryDoc, ParsedFunction } from "@/lib/presentation/types";
import { renderHighlightedTokens, tokenizeCppLines } from "./cppHighlight";
import { renderFormattedBlock, renderInlineFormatted } from "./inlineFormat";

interface FunctionExplorerProps {
  functions: ParsedFunction[];
  fileSummaries: FileSummaryDoc[];
  requestedTarget: string | null;
  onClearRequestedTarget: () => void;
}

interface FunctionSourceEntry {
  file: string;
  startLine: number;
  endLine: number;
  code: string;
  comments: Record<string, string>;
}

type FunctionSourceMap = Record<string, FunctionSourceEntry>;

let cachedSourceMap: FunctionSourceMap | null = null;
let pendingSourceLoad: Promise<FunctionSourceMap> | null = null;

function loadFunctionSources(): Promise<FunctionSourceMap> {
  if (cachedSourceMap) {
    return Promise.resolve(cachedSourceMap);
  }
  if (!pendingSourceLoad) {
    pendingSourceLoad = import("@/lib/presentation/functionSource.json").then(
      (mod) => {
        const data = (mod.default ?? mod) as FunctionSourceMap;
        cachedSourceMap = data;
        return data;
      }
    );
  }
  return pendingSourceLoad;
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const isBulletList =
    lines.length > 0 && lines.every((l) => /^[-*]\s+/.test(l.trim()));
  if (isBulletList) {
    return (
      <ul className="space-y-1.5 list-disc pl-4">
        {lines.map((line, i) => (
          <li key={i}>
            {renderInlineFormatted(line.trim().replace(/^[-*]\s+/, ""))}
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className="space-y-1.5">
      {lines.map((line, i) => (
        <p key={i}>{renderInlineFormatted(line.trim())}</p>
      ))}
    </div>
  );
}

interface FunctionSourceBlockProps {
  entry: FunctionSourceEntry;
}

function FunctionSourceBlock({ entry }: FunctionSourceBlockProps) {
  const tokenizedLines = useMemo(() => tokenizeCppLines(entry.code), [entry.code]);
  const rawLines = useMemo(() => entry.code.split("\n"), [entry.code]);
  const hasComments = Object.keys(entry.comments).length > 0;

  return (
    <div className="border-t border-slate-800 bg-[#0B1120]">
      <div className="px-3 py-1.5 border-b border-slate-800/80 bg-[#0F172A]/80 flex flex-wrap items-center justify-between gap-2 text-[10px]">
        <span className="font-mono text-slate-400">
          {entry.file} · строки {entry.startLine}-{entry.endLine}
        </span>
        {hasComments && (
          <span className="italic text-amber-300/90">
            {"// пояснения к коду"}
          </span>
        )}
      </div>

      <div
        className="max-h-[360px] overflow-y-auto overflow-x-auto print:max-h-none print:overflow-visible"
        style={{ tabSize: 4 }}
      >
        <div className="py-2 font-mono text-[11px] leading-relaxed min-w-full w-max">
          {rawLines.map((_, idx) => {
            const comment = entry.comments[String(idx)];
            const lineNum = entry.startLine + idx;
            return (
              <React.Fragment key={idx}>
                {comment && (
                  <div
                    data-added-comment="true"
                    className="mx-2 my-1 px-2.5 py-1 rounded-r border-l-2 border-amber-400/60 bg-amber-500/[0.07] font-sans italic text-[11px] leading-snug text-amber-200/95 whitespace-normal max-w-[44ch] sm:max-w-[56ch]"
                  >
                    {"// "}{comment}
                  </div>
                )}
                <div className="flex px-2 hover:bg-slate-800/35">
                  <span
                    className="w-9 shrink-0 select-none text-right pr-3 text-slate-600 tabular-nums"
                    aria-hidden="true"
                  >
                    {lineNum}
                  </span>
                  <code
                    data-source-line="true"
                    className="whitespace-pre text-slate-200"
                  >
                    {renderHighlightedTokens(tokenizedLines[idx] ?? [])}
                  </code>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function FunctionExplorer({
  functions,
  fileSummaries,
  requestedTarget,
  onClearRequestedTarget,
}: FunctionExplorerProps) {
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string>(
    functions[0]?.id ?? ""
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sourceMap, setSourceMap] = useState<FunctionSourceMap | null>(
    cachedSourceMap
  );
  const [sourceLoading, setSourceLoading] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);

  const ensureSourcesLoaded = useCallback(() => {
    if (cachedSourceMap) {
      setSourceMap(cachedSourceMap);
      return;
    }
    setSourceLoading(true);
    setSourceError(null);
    loadFunctionSources()
      .then((data) => {
        setSourceMap(data);
        setSourceLoading(false);
      })
      .catch(() => {
        setSourceError("Не удалось загрузить исходный код функции.");
        setSourceLoading(false);
      });
  }, []);

  const handleToggleFunction = useCallback(
    (id: string) => {
      setSelectedId(id);
      setExpandedId((prev) => {
        const next = prev === id ? null : id;
        if (next !== null) {
          ensureSourcesLoaded();
        }
        return next;
      });
    },
    [ensureSourcesLoaded]
  );

  // Lookup maps so clicking any `Вызывает` or `Вызывается из` token resolves cleanly
  const fnIndex = useMemo(() => {
    const byId = new Map<string, ParsedFunction>();
    const byName = new Map<string, ParsedFunction>();
    const byBase = new Map<string, ParsedFunction>();
    for (const f of functions) {
      byId.set(f.id, f);
      byName.set(f.name, f);
      if (!byBase.has(f.baseName)) {
        byBase.set(f.baseName, f);
      }
    }
    return { byId, byName, byBase };
  }, [functions]);

  const resolveToken = (token: string): ParsedFunction | undefined => {
    const clean = token.replace(/\(\)$/, "").trim();
    return (
      fnIndex.byId.get(clean) ||
      fnIndex.byName.get(clean) ||
      fnIndex.byBase.get(clean) ||
      functions.find(
        (f) =>
          f.name.toLowerCase() === clean.toLowerCase() ||
          f.baseName.toLowerCase() === clean.toLowerCase()
      )
    );
  };

  // Handle cross-links coming from 3D Map, Call Flows, Algorithms, or Defence Playbook
  useEffect(() => {
    if (!requestedTarget) return;
    const found = resolveToken(requestedTarget);
    if (found) {
      setSelectedId(found.id);
      setSelectedFile("all");
      setSearch("");
    } else {
      setSearch(requestedTarget);
      setSelectedFile("all");
    }
    onClearRequestedTarget();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedTarget]);

  const filteredFunctions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return functions.filter((f) => {
      if (selectedFile !== "all" && f.file !== selectedFile) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.file.toLowerCase().includes(q) ||
        f.signature.toLowerCase().includes(q) ||
        f.summary.toLowerCase().includes(q) ||
        f.errors.toLowerCase().includes(q)
      );
    });
  }, [functions, search, selectedFile]);

  const activeFn = useMemo(() => {
    return (
      fnIndex.byId.get(selectedId) ??
      filteredFunctions[0] ??
      functions[0]
    );
  }, [fnIndex, selectedId, filteredFunctions, functions]);

  const activeFileOverview = useMemo(
    () => fileSummaries.find((fs) => fs.file === activeFn?.file),
    [fileSummaries, activeFn]
  );

  if (!activeFn) {
    return (
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-6 text-sm text-slate-300">
        Справочник функций не загружен.
      </div>
    );
  }

  const activeLayer = LAYER_META[activeFn.layer];

  return (
    <div className="space-y-4">
      {/* Search & File Filter Toolbar */}
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Поиск среди ${functions.length} функций`}
              className="w-full rounded-lg bg-[#0B1120] border border-slate-700 pl-9 pr-9 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Очистить поиск"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
            Найдено: <span className="text-sky-300 font-semibold">{filteredFunctions.length}</span> /{" "}
            {functions.length}
          </div>
        </div>

        {/* File filter strip */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedFile("all")}
            className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              selectedFile === "all"
                ? "bg-sky-500 text-slate-950 font-semibold"
                : "bg-[#0B1120] text-slate-300 border border-slate-800 hover:border-slate-600"
            }`}
          >
            Все файлы ({functions.length})
          </button>
          {fileSummaries
            .filter((fs) => fs.functionCount > 0)
            .map((fs) => {
              const short = fs.file.split("/").pop() ?? fs.file;
              const active = selectedFile === fs.file;
              return (
                <button
                  key={fs.file}
                  type="button"
                  onClick={() => setSelectedFile(fs.file)}
                  className={`px-2.5 py-1 rounded-md font-mono text-xs transition-colors cursor-pointer ${
                    active
                      ? "bg-sky-500/20 text-sky-200 border border-sky-400"
                      : "bg-[#0B1120] text-slate-400 border border-slate-800 hover:text-slate-200 hover:border-slate-600"
                  }`}
                >
                  {short} <span className="opacity-65 tabular-nums">({fs.functionCount})</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Master-Detail Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Function list with inline source accordion */}
        <div className="lg:col-span-5 rounded-xl border border-slate-700/70 bg-[#111C33] overflow-hidden flex flex-col max-h-[65vh] sm:max-h-[70vh] lg:max-h-none lg:h-[clamp(620px,75vh,860px)] print:max-h-none print:h-auto">
          <div className="px-3.5 py-2.5 border-b border-slate-800 bg-[#0F172A] text-xs font-semibold text-slate-300 flex items-center justify-between gap-2">
            <span>Функции MANPAGE_RU.md</span>
            <span className="font-mono text-slate-400 tabular-nums">
              {filteredFunctions.length}
            </span>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70 print:overflow-visible">
            {filteredFunctions.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                По запросу «{search}» функции не найдены.
              </div>
            ) : (
              filteredFunctions.map((fn) => {
                const isSel = fn.id === activeFn.id;
                const isExpanded = expandedId === fn.id;
                const layer = LAYER_META[fn.layer];
                const shortFile = fn.file.split("/").pop();
                const panelId = `fn-source-${fn.id}`;
                const sourceEntry = sourceMap?.[fn.id];

                return (
                  <div key={fn.id}>
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => handleToggleFunction(fn.id)}
                      className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-400 focus-visible:-outline-offset-2 ${
                        isSel
                          ? "bg-sky-500/15 text-slate-50"
                          : "hover:bg-slate-800/60 text-slate-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <ChevronRight
                            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                              isExpanded
                                ? "rotate-90 text-sky-400"
                                : "text-slate-500"
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={`font-mono text-xs font-semibold truncate ${
                              isSel ? "text-sky-300" : "text-slate-100"
                            }`}
                          >
                            {fn.name}
                          </span>
                        </span>
                        <span className={`text-[10px] font-medium shrink-0 ${layer.textClass}`}>
                          {shortFile}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 pl-5 line-clamp-1">
                        {fn.summary.replace(/`/g, "")}
                      </p>
                    </button>

                    {isExpanded && (
                      <div id={panelId} role="region" aria-label={`Исходный код ${fn.name}`}>
                        {sourceEntry ? (
                          <FunctionSourceBlock entry={sourceEntry} />
                        ) : sourceLoading ? (
                          <div className="px-4 py-3 border-t border-slate-800 bg-[#0B1120] text-xs text-slate-400">
                            Загрузка исходного кода...
                          </div>
                        ) : (
                          <div className="px-4 py-3 border-t border-slate-800 bg-[#0B1120] text-xs text-rose-300">
                            {sourceError ?? "Исходный код для этой функции не найден."}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Detailed Function Reference + Clickable Call Graph */}
        <article className="lg:col-span-7 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4 lg:h-[clamp(620px,75vh,860px)] lg:overflow-y-auto print:h-auto print:overflow-visible">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`font-semibold ${activeLayer.textClass}`}>
                  {activeLayer.shortRu}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-slate-300 flex items-center gap-1">
                  <FileCode2 className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  {activeFn.file}
                </span>
              </div>
              <h3 className="mt-1 font-mono text-xl font-bold text-slate-50 flex items-center gap-2">
                <Code2 className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{activeFn.name}</span>
              </h3>
            </div>
          </div>

          {/* Exact C++ Signature */}
          {activeFn.signature && (
            <pre className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 font-mono text-xs sm:text-sm text-sky-200 overflow-x-auto leading-relaxed">
              <code>{activeFn.signature}</code>
            </pre>
          )}

          {/* Summary */}
          <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line">
            {renderInlineFormatted(activeFn.summary)}
          </p>

          {/* Interactive Local Call Graph (Вызывает ↔ Вызывается из) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Вызывает →</span>
              </div>
              {activeFn.calls.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeFn.calls.map((tok) => {
                    const resolved = resolveToken(tok);
                    if (resolved) {
                      return (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => setSelectedId(resolved.id)}
                          className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/50 hover:bg-sky-500/30 font-mono text-xs text-sky-200 transition-colors cursor-pointer"
                        >
                          {tok}
                        </button>
                      );
                    }
                    return (
                      <span
                        key={tok}
                        className="px-1.5 py-0.5 font-mono text-xs text-slate-400"
                        title="Внешняя / стандартная функция (C++ / ImGui / ОС)"
                      >
                        {tok}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {activeFn.callsRaw || "Не вызывает другие функции проекта."}
                </p>
              )}
            </div>

            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <ArrowDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>← Вызывается из</span>
              </div>
              {activeFn.calledBy.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activeFn.calledBy.map((tok) => {
                    const resolved = resolveToken(tok);
                    if (resolved) {
                      return (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => setSelectedId(resolved.id)}
                          className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/50 hover:bg-emerald-500/30 font-mono text-xs text-emerald-200 transition-colors cursor-pointer"
                        >
                          {tok}
                        </button>
                      );
                    }
                    return (
                      <span
                        key={tok}
                        className="px-1.5 py-0.5 font-mono text-xs text-slate-400"
                      >
                        {tok}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  {activeFn.calledByRaw || "Точка входа или внешний вызов."}
                </p>
              )}
            </div>
          </div>

          {/* Structured MANPAGE sections */}
          <div className="space-y-3 text-xs leading-relaxed">
            {activeFn.parameters && (
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-3.5">
                <div className="font-semibold text-slate-200 mb-1">Параметры</div>
                <div className="text-slate-300">{renderFormattedText(activeFn.parameters)}</div>
              </div>
            )}

            {activeFn.returns && (
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-3.5">
                <div className="font-semibold text-slate-200 mb-1">Результат</div>
                <div className="text-slate-300">{renderFormattedText(activeFn.returns)}</div>
              </div>
            )}

            {activeFn.errors && (
              <div className="rounded-lg bg-rose-950/25 border border-rose-500/30 p-3.5">
                <div className="font-semibold text-rose-300 mb-1 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ошибки и отклонения</span>
                </div>
                <div className="text-slate-200">{renderFormattedText(activeFn.errors)}</div>
              </div>
            )}

            {activeFn.sideEffects && (
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-3.5">
                <div className="font-semibold text-amber-300 mb-1">Побочные эффекты</div>
                <div className="text-slate-300">{renderFormattedText(activeFn.sideEffects)}</div>
              </div>
            )}

            {activeFn.example && (
              <div className="rounded-lg bg-slate-900/60 border border-slate-800 p-3.5">
                <div className="font-semibold text-sky-300 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Пример</span>
                </div>
                <div className="text-slate-300 text-xs leading-relaxed">
                  {renderFormattedBlock(activeFn.example)}
                </div>
              </div>
            )}

            {activeFileOverview && (
              <div className="border-t border-slate-800 pt-3 text-[11px] text-slate-400 leading-relaxed">
                <span className="font-semibold text-slate-300">Контекст файла {activeFn.file}: </span>
                {renderInlineFormatted(
                  activeFileOverview.overview.slice(0, 260) +
                    (activeFileOverview.overview.length > 260 ? "…" : "")
                )}
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}
