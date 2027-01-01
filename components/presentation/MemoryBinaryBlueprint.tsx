"use client";

import React, { useState } from "react";
import { CheckCircle2, Cpu, HardDrive, Info, ShieldCheck } from "lucide-react";
import { MEMORY_LAYOUTS } from "@/lib/presentation/architectureData";
import { ByteField } from "@/lib/presentation/types";

const ROLE_STYLES: Record<
  ByteField["role"],
  { bg: string; border: string; text: string; labelRu: string }
> = {
  key: {
    bg: "bg-sky-500/20",
    border: "border-sky-400/70",
    text: "text-sky-200",
    labelRu: "Ключ / Сигнатура",
  },
  text: {
    bg: "bg-indigo-500/15",
    border: "border-indigo-400/50",
    text: "text-indigo-200",
    labelRu: "Фиксированный текст",
  },
  numeric: {
    bg: "bg-emerald-500/15",
    border: "border-emerald-400/60",
    text: "text-emerald-200",
    labelRu: "Число / int32_t",
  },
  nested: {
    bg: "bg-teal-500/20",
    border: "border-teal-400/60",
    text: "text-teal-200",
    labelRu: "Вложенная структура",
  },
  padding: {
    bg: "bg-amber-500/20",
    border: "border-amber-400/70",
    text: "text-amber-200",
    labelRu: "Явное выравнивание pad / reserved",
  },
  checksum: {
    bg: "bg-rose-500/20",
    border: "border-rose-400/70",
    text: "text-rose-200",
    labelRu: "Контрольная сумма CRC-32",
  },
};

export default function MemoryBinaryBlueprint() {
  const [structId, setStructId] = useState<string>(MEMORY_LAYOUTS[0].id);
  const activeLayout =
    MEMORY_LAYOUTS.find((l) => l.id === structId) ?? MEMORY_LAYOUTS[0];
  const [selectedFieldName, setSelectedFieldName] = useState<string>(
    activeLayout.fields[0].name
  );

  const selectedField =
    activeLayout.fields.find((f) => f.name === selectedFieldName) ??
    activeLayout.fields[0];

  const handleSelectStruct = (id: string) => {
    setStructId(id);
    const next = MEMORY_LAYOUTS.find((l) => l.id === id) ?? MEMORY_LAYOUTS[0];
    setSelectedFieldName(next.fields[0].name);
  };

  return (
    <div className="space-y-4">
      {/* Struct selector bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {MEMORY_LAYOUTS.map((layout) => {
            const active = layout.id === activeLayout.id;
            return (
              <button
                key={layout.id}
                type="button"
                onClick={() => handleSelectStruct(layout.id)}
                className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-sky-500 text-slate-950 font-semibold"
                    : "bg-[#111C33] text-slate-300 border border-slate-700/80 hover:text-white hover:border-slate-500"
                }`}
              >
                <span className="font-mono">{layout.title.split(" ")[0] === "struct" ? layout.title.split(" ")[1] : layout.title.split(" ")[0]}</span>
                <span className={`ml-2 font-mono text-xs tabular-nums ${active ? "text-slate-900" : "text-slate-400"}`}>
                  {layout.totalBytes} Б
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-400 font-mono tabular-nums">
          sizeof(Library) ≈ 276 КБ · Book[1000] = 148 КБ · Reader[1000] = 128 КБ
        </div>
      </div>

      {/* Interactive byte strip blueprint */}
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-mono text-lg font-bold text-slate-50">
              {activeLayout.title}
            </h3>
            <p className="text-sm text-slate-300 mt-0.5">{activeLayout.subtitleRu}</p>
          </div>
          <span className="font-mono text-sm font-semibold text-sky-300 tabular-nums">
            Итого: {activeLayout.totalBytes} байт (смещения 0..{activeLayout.totalBytes - 1})
          </span>
        </div>

        {/* Byte bar (proportional with minimum readable width) */}
        <div className="space-y-2">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Кликните на любое поле схемы, чтобы проверить смещение и назначение</span>
            <span className="font-mono">0 Б → {activeLayout.totalBytes} Б</span>
          </div>
          <div className="flex flex-wrap xl:flex-nowrap gap-2 w-full overflow-x-auto pb-1">
            {activeLayout.fields.map((field) => {
              const style = ROLE_STYLES[field.role];
              const isSelected = field.name === selectedField.name;
              const weight = Math.max(1, Math.sqrt(field.size) * 1.2);

              return (
                <button
                  key={field.name}
                  type="button"
                  onClick={() => setSelectedFieldName(field.name)}
                  style={{ flexGrow: weight }}
                  className={`min-w-[116px] rounded-lg border px-3 py-3 text-left transition-all cursor-pointer ${
                    style.bg
                  } ${
                    isSelected
                      ? "border-white ring-2 ring-sky-400/70"
                      : `${style.border} opacity-90 hover:opacity-100`
                  }`}
                >
                  <div className="font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                    +{field.offset}..{field.offset + field.size - 1}
                  </div>
                  <div className={`font-mono text-xs font-semibold mt-1 whitespace-nowrap ${style.text}`}>
                    {field.name}
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 mt-1 tabular-nums whitespace-nowrap">
                    {field.size} Б
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected field detail + static_asserts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2 border-t border-slate-800">
          <div className="lg:col-span-7 rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-base font-bold text-sky-300">
                {selectedField.name}
              </span>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {selectedField.cppType} · смещение {selectedField.offset} Б · размер{" "}
                {selectedField.size} Б
              </span>
            </div>
            <div className={`text-xs font-semibold ${ROLE_STYLES[selectedField.role].text}`}>
              {ROLE_STYLES[selectedField.role].labelRu}
            </div>
            <p className="text-sm text-slate-200 leading-relaxed pt-1">
              {selectedField.noteRu}
            </p>
          </div>

          <div className="lg:col-span-5 rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Гарантии компиляции и формата</span>
            </div>
            <div className="space-y-1.5">
              {activeLayout.staticAsserts.map((line) => (
                <div
                  key={line}
                  className="font-mono text-xs text-slate-200 bg-slate-900/90 px-2.5 py-1.5 rounded border border-slate-800"
                >
                  {line}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Design rationale */}
        <div className="rounded-lg bg-slate-900/70 border border-slate-800 px-4 py-3 flex items-start gap-3">
          <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm text-slate-300 leading-relaxed">
            <span className="font-semibold text-slate-100">Почему выбрана именно такая структура: </span>
            {activeLayout.rationaleRu}
          </div>
        </div>
      </div>

      {/* Bottom 3 engineering decision cards (no decorative borders or pills) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Цены в целых центах (int32_t)</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Вместо <span className="font-mono text-slate-100">float/double</span> (где 0.1 + 0.2 ≠ 0.3) используется <span className="font-mono text-slate-100">priceCents</span> [0..999 999].
            Даже 1000 книг по 9 999.99 EUR дают 999 999 000 центов, что меньше половины <span className="font-mono text-slate-100">INT32_MAX</span>.
          </p>
        </div>

        <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <Cpu className="w-4 h-4" aria-hidden="true" />
            <span>Единый источник истины о выдаче</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            В <span className="font-mono text-slate-100">Book</span> нет флага <span className="font-mono text-slate-100">isBorrowed</span>. Выдача хранится только в <span className="font-mono text-slate-100">Reader.loan.bookIsbn</span>:
            исключён класс багов с рассинхронизацией двух таблиц; статус вычисляется за O(readers).
          </p>
        </div>

        <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <HardDrive className="w-4 h-4" aria-hidden="true" />
            <span>Явные pad[2] и CURRENT_YEAR = 2026</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Новые записи из формы создаются обнулёнными. При загрузке существующие байты <span className="font-mono text-slate-100">pad[2]</span> не проверяются.
            Фиксированный <span className="font-mono text-slate-100">CURRENT_YEAR = 2026</span> делает валидацию и тесты независимыми от часов ОС.
          </p>
        </div>
      </div>
    </div>
  );
}
