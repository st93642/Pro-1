"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  FileCode2,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { PresentationPayload } from "@/lib/presentation/types";

interface ProjectOverviewSlideProps {
  stats: PresentationPayload["stats"];
  onGoToSlide: (slideIndex: number) => void;
}

export default function ProjectOverviewSlide({
  stats,
  onGoToSlide,
}: ProjectOverviewSlideProps) {
  return (
    <div className="space-y-6">
      {/* Blueprint Hero Panel */}
      <section className="rounded-xl border border-slate-700/70 bg-[#111C33] p-6 sm:p-8 relative overflow-hidden">
        <div className="max-w-3xl space-y-4">
          <div className="text-xs font-mono text-sky-300 tracking-wide">
            TSI · Индивидуальный проект по программированию · C++17 · Код студента 93642
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50 leading-tight"
            style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}
          >
            Настольная система управления библиотекой на C++17
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
            Полный инженерный разбор оригинального проекта <span className="font-mono text-slate-100">individualProjectGui</span> (Dear ImGui + GLFW + OpenGL 3): 3D/2D карта архитектуры, побайтовая раскладка структур, алгоритмы поиска, устойчивой сортировки слиянием и уплотнения, журнал WAL с CRC-32 и интерактивный справочник всех {stats.totalFunctionsInManpage} функций.
          </p>
          <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">
            WAL (write-ahead log) означает журнал с упреждающей записью: журнал записывается до файлов данных, поэтому прерванное сохранение можно завершить или отбросить целиком.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onGoToSlide(1)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-500 text-slate-950 font-semibold text-sm hover:bg-sky-400 transition-colors cursor-pointer"
            >
              <Box className="w-4 h-4" aria-hidden="true" />
              <span>Открыть 3D карту архитектуры</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onGoToSlide(8)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800/90 border border-slate-700 text-slate-100 font-medium text-sm hover:border-sky-400/70 hover:text-white transition-colors cursor-pointer"
            >
              <FileCode2 className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>Справочник {stats.totalFunctionsInManpage} функций</span>
            </button>

            <Link
              href="/demo"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 font-medium text-sm hover:bg-emerald-500/25 transition-colors"
            >
              <span>Запустить веб-демо (.bin)</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6 Core Numeric Indicators */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Исходный код", value: "2 862", sub: "строк · 10 файлов", accent: "text-sky-300" },
          {
            label: "Справочник MANPAGE",
            value: String(stats.totalFunctionsInManpage),
            sub: "152 .cpp + 10 в .h",
            accent: "text-emerald-300",
          },
          { label: "Память Library", value: "~276 КБ", sub: "1000 книг + 1000 чит.", accent: "text-indigo-300" },
          { label: "Предупреждения", value: "0", sub: "MSVC · MinGW · GCC", accent: "text-emerald-300" },
          { label: "Valgrind Memcheck", value: "0 ошибок", sub: "0 утечек памяти", accent: "text-teal-300" },
          { label: "Ручные сценарии", value: "31", sub: "378 коммитов · 26 разных дней", accent: "text-amber-300" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-700/70 bg-[#111C33] p-4 flex flex-col justify-between"
          >
            <div className="text-xs text-slate-400">{item.label}</div>
            <div className={`mt-2 font-mono text-2xl font-bold tabular-nums ${item.accent}`}>
              {item.value}
            </div>
            <div className="mt-1 text-[11px] text-slate-400">{item.sub}</div>
          </div>
        ))}
      </section>

      {/* Datasets + Engineering Verification */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Two real binary datasets */}
        <div className="lg:col-span-7 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <Database className="w-4 h-4 text-sky-400" aria-hidden="true" />
              <span>Два проверочных бинарных набора данных</span>
            </h2>
            <span className="font-mono text-xs text-slate-400">books.bin + readers.bin</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-sky-300">data_demo</span>
                <span className="text-xs text-slate-400">Для показа на защите</span>
              </div>
              <dl className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <dt className="text-slate-400">Записи</dt>
                  <dd className="text-slate-100">5 книг · 3 чит. · 2 выдачи</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Размеры .bin</dt>
                  <dd className="text-slate-200">756 Б и 400 Б</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Сумма / Средняя</dt>
                  <dd className="text-emerald-300">149.97 € / 29.99 €</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">На руках</dt>
                  <dd className="text-amber-300">83.33 €</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-emerald-300">data_large</span>
                <span className="text-xs text-slate-400">Нагрузка и замеры</span>
              </div>
              <dl className="space-y-1 text-xs font-mono tabular-nums">
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-slate-400 shrink-0">Записи</dt>
                  <dd className="ml-auto text-right text-slate-100">990 книг · 120 чит. · 72 выдачи *</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-slate-400 shrink-0">Размеры .bin</dt>
                  <dd className="ml-auto text-right text-slate-200">146 536 Б и 15 376 Б</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-slate-400 shrink-0">Сумма / Средняя</dt>
                  <dd className="ml-auto text-right text-emerald-300">27 143.01 € / 27.41 € *</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-x-2">
                  <dt className="text-slate-400 shrink-0">На руках</dt>
                  <dd className="ml-auto text-right text-amber-300">1 909.64 € *</dd>
                </div>
              </dl>
            </div>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            * Вычислено по файлам <span className="font-mono">Project-1/data_large</span> так же, как в <span className="font-mono">libraryStatistics</span>. В отчёте для этого набора указаны 990 книг и 120 читателей, а эти значения статистики не приведены.
          </p>
        </div>

        {/* Cross-platform build & quality guarantees */}
        <div className="lg:col-span-5 rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
          <h2 className="text-base font-bold text-slate-50 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            <span>Сборка и верификация качества</span>
          </h2>
          <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">3 компилятора без предупреждений:</strong> Visual Studio 2026, MSVC 14.52 (<span className="font-mono text-slate-100">/W4</span>), MinGW GCC 16.2 (<span className="font-mono text-slate-100">-Wall -Wextra -Wpedantic</span>), Linux GCC 15.2.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Cpu className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">Фиксированные массивы в ядре:</strong> вся база, виды и буфер сортировки <span className="font-mono">scratch[1000]</span> имеют фиксированный размер. В алгоритмах и представлениях нет аллокаций под записи и индексы, для строк фильтров используется <span className="font-mono">std::string</span>. По данным Massif, при загрузке кратковременно выделяются два файловых буфера, 8 192 и 4 096 байт.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Terminal className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-slate-100">Восстановление после сбоев:</strong> журнал <span className="font-mono">library.journal</span> с <span className="font-mono">CRC-32</span> и заменой через <span className="font-mono">.tmp</span>.
              </span>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
