"use client";

import React, { useState } from "react";
import { AlertOctagon, CheckCircle2, Code2, HardDrive, ShieldCheck, Zap } from "lucide-react";

interface WalJournalSimulatorProps {
  onInspectFunction: (fnName: string) => void;
}

interface CrashPoint {
  step: number;
  labelRu: string;
  actionCpp: string;
  booksBin: "old" | "new";
  readersBin: "old" | "new";
  tmpFiles: string;
  journalState: "absent" | "partial_bad_crc" | "valid_crc" | "removed";
  replacedCount: number;
  recoveryRu: string;
  discardRu: string;
}

const CRASH_POINTS: CrashPoint[] = [
  {
    step: 1,
    labelRu: "Сбой во время записи журнала (битый CRC)",
    actionCpp: "writeJournal() прервана на полпути",
    booksBin: "old",
    readersBin: "old",
    tmpFiles: "library.journal.tmp (незавершён)",
    journalState: "partial_bad_crc",
    replacedCount: 0,
    recoveryRu:
      "recoverJournal() обнаруживает несовпадение длины/CRC-32, удаляет повреждённый журнал и безопасно загружает нетронутую старую пару books.bin + readers.bin.",
    discardRu:
      "При Discard (libraryDropSave): 0 файлов заменено → временный журнал удаляется, старая база на диске цела.",
  },
  {
    step: 2,
    labelRu: "Журнал записан (CRC валиден), .bin ещё старые",
    actionCpp: "writeJournal() + flush завершены",
    booksBin: "old",
    readersBin: "old",
    tmpFiles: "нет",
    journalState: "valid_crc",
    replacedCount: 0,
    recoveryRu:
      "При следующем старте recoverJournal() проверяет magic LIBJRNL1 и CRC-32: оба валидны! Дописывает новые books.bin и readers.bin из журнала, затем удаляет журнал.",
    discardRu:
      "replacedCount == 0: если пользователь нажмёт Discard после ошибки диска до замены файлов, libraryDropSave может безопасно удалить журнал.",
  },
  {
    step: 3,
    labelRu: "Пишется books.bin.tmp (переименование не случилось)",
    actionCpp: "writeTable(books) пишет .tmp",
    booksBin: "old",
    readersBin: "old",
    tmpFiles: "books.bin.tmp",
    journalState: "valid_crc",
    replacedCount: 0,
    recoveryRu:
      "Целевой books.bin ещё не затронут. recoverJournal() берёт согласованный снимок из валидного library.journal, обновляет оба .bin и завершает транзакцию.",
    discardRu: "replacedCount == 0 → при Discard старые оба файла всё ещё согласованы.",
  },
  {
    step: 4,
    labelRu: "КРИТИЧЕСКАЯ ТОЧКА: books.bin НОВЫЙ, readers.bin СТАРЫЙ!",
    actionCpp: "rename(books.bin.tmp → books.bin) выполнен, сбой до readers.bin",
    booksBin: "new",
    readersBin: "old",
    tmpFiles: "readers.bin.tmp (или нет)",
    journalState: "valid_crc",
    replacedCount: 1,
    recoveryRu:
      "Без WAL здесь база бы рассыпалась (выдача читателя ссылалась бы на удалённую книгу)! Но recoverJournal() видит валидный library.journal, перезаписывает оба файла из снимка и записывает согласованное состояние в оба файла.",
    discardRu:
      "replacedCount == 1: libraryDropSave НЕ удаляет журнал при Discard, чтобы при следующем запуске recoverJournal обязательно догнал readers.bin до books.bin!",
  },
  {
    step: 5,
    labelRu: "Оба .bin заменены, сбой до удаления журнала",
    actionCpp: "rename(readers.bin.tmp → readers.bin) выполнен",
    booksBin: "new",
    readersBin: "new",
    tmpFiles: "нет",
    journalState: "valid_crc",
    replacedCount: 2,
    recoveryRu:
      "recoverJournal() идемпотентно повторяет запись тех же новых данных из валидного журнала и удаляет library.journal: результат абсолютно корректен.",
    discardRu: "Оба файла уже обновлены, данные сохранены полностью.",
  },
  {
    step: 6,
    labelRu: "Нормальное завершение транзакции",
    actionCpp: "std::remove(library.journal) · unsaved = false",
    booksBin: "new",
    readersBin: "new",
    tmpFiles: "нет",
    journalState: "removed",
    replacedCount: 2,
    recoveryRu:
      "library.journal отсутствует, обычный быстрый запуск: readTable() читает books.bin и readers.bin, а checkLoaded() проверяет целостность ссылок и инварианты.",
    discardRu: "Несохранённых изменений нет.",
  },
];

export default function WalJournalSimulator({
  onInspectFunction,
}: WalJournalSimulatorProps) {
  const [selectedStep, setSelectedStep] = useState<number>(4);
  const cp = CRASH_POINTS.find((c) => c.step === selectedStep) ?? CRASH_POINTS[3];

  const stateBadge = (state: "old" | "new") =>
    state === "new" ? (
      <span className="font-mono text-xs font-semibold text-emerald-300">НОВЫЕ ДАННЫЕ (v2)</span>
    ) : (
      <span className="font-mono text-xs font-semibold text-slate-400">СТАРЫЕ ДАННЫЕ (v1)</span>
    );

  return (
    <div className="space-y-4">
      {/* 6-step crash injection selector */}
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-50 flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span>Симулятор обрыва питания (kill -9) на 6 этапах librarySave()</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Выберите любой этап сохранения, чтобы смоделировать аварию и проверить поведение recoverJournal()
            </p>
            <p className="text-xs text-slate-300 mt-1">
              WAL (write-ahead log): журнал записывается до файлов данных. Целый журнал позволяет завершить сохранение, а неполный или повреждённый отбрасывается целиком.
            </p>
          </div>
          <span className="font-mono text-xs text-amber-300 tabular-nums">
            Заменено файлов: {cp.replacedCount} / 2
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {CRASH_POINTS.map((item) => {
            const active = item.step === cp.step;
            const isCritical = item.step === 4;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setSelectedStep(item.step)}
                className={`text-left rounded-lg border p-3 transition-all cursor-pointer ${
                  active
                    ? isCritical
                      ? "bg-amber-500/20 border-amber-400 text-amber-100"
                      : "bg-sky-500/20 border-sky-400 text-slate-50"
                    : "bg-[#0B1120] border-slate-800 text-slate-300 hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span>Этап {item.step}</span>
                  {isCritical && <AlertOctagon className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />}
                  {item.step === 6 && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />}
                </div>
                <div className="text-xs font-medium mt-1 leading-snug">
                  {item.labelRu}
                </div>
              </button>
            );
          })}
        </div>

        {/* Disk file matrix at crash point */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <HardDrive className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>books.bin</span>
            </div>
            <div className="mt-2">{stateBadge(cp.booksBin)}</div>
          </div>

          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <HardDrive className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>readers.bin</span>
            </div>
            <div className="mt-2">{stateBadge(cp.readersBin)}</div>
          </div>

          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-400">
              <HardDrive className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>library.journal</span>
            </div>
            <div className="mt-2 font-mono text-xs font-semibold">
              {cp.journalState === "valid_crc" && (
                <span className="text-amber-300">ЕСТЬ · CRC-32 ВАЛИДЕН</span>
              )}
              {cp.journalState === "partial_bad_crc" && (
                <span className="text-rose-400">ПОВРЕЖДЁН · CRC ≠</span>
              )}
              {cp.journalState === "removed" && (
                <span className="text-emerald-300">УДАЛЁН (чисто)</span>
              )}
              {cp.journalState === "absent" && (
                <span className="text-slate-400">ОТСУТСТВУЕТ</span>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-3.5">
            <div className="font-mono text-xs text-slate-400">Временные .tmp</div>
            <div className="mt-2 font-mono text-xs text-slate-200">{cp.tmpFiles}</div>
          </div>
        </div>

        {/* Recovery explanation */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/40 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Что сделает recoverJournal() при следующем запуске</span>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{cp.recoveryRu}</p>
          </div>

          <div className="rounded-lg bg-[#0B1120] border border-slate-800 p-4 space-y-1.5">
            <div className="text-xs font-semibold text-sky-300">
              Момент сбоя: {cp.actionCpp}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{cp.discardRu}</p>
          </div>
        </div>
      </div>

      {/* CRC-32 segmented calculation blueprint */}
      <div className="rounded-xl border border-slate-700/70 bg-[#111C33] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-50">
            Почему journalCrc32() считает сумму по частям без обнуления поля crc32?
          </h4>
          <div className="flex flex-wrap gap-2">
            {["journalCrc32", "writeJournal", "writeTable", "recoverJournal", "checkLoaded", "libraryDropSave"].map((fn) => (
              <button
                key={fn}
                type="button"
                onClick={() => onInspectFunction(fn)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-700 hover:border-sky-400 font-mono text-xs text-sky-300 transition-colors cursor-pointer"
              >
                <Code2 className="w-3 h-3" aria-hidden="true" />
                <span>{fn}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-2 font-mono text-xs">
          <div className="rounded-lg bg-sky-500/15 border border-sky-400/60 p-3">
            <div className="text-sky-300 font-semibold">1. Заголовок [0..23]</div>
            <div className="text-slate-300 mt-1">magic + sizes + counts (24 Б)</div>
          </div>
          <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/60 p-3">
            <div className="text-emerald-300 font-semibold">2. Массив books[]</div>
            <div className="text-slate-300 mt-1">148 Б × bookCount</div>
          </div>
          <div className="rounded-lg bg-teal-500/15 border border-teal-400/60 p-3">
            <div className="text-teal-300 font-semibold">3. Массив readers[]</div>
            <div className="text-slate-300 mt-1">128 Б × readerCount</div>
          </div>
          <div className="rounded-lg bg-rose-500/15 border border-rose-400/60 p-3">
            <div className="text-rose-300 font-semibold">× Поле crc32 [24..27]</div>
            <div className="text-slate-300 mt-1">НЕ включается в расчёт!</div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          Нулевые байты всё равно сдвигают регистр CRC-32 и меняют итоговый хэш, поэтому нельзя просто обнулить поле <span className="font-mono text-slate-100">crc32</span> и скормить весь 28-байтный заголовок. Вместо этого <span className="font-mono text-sky-300">journalCrc32</span> последовательно обновляет регистр тремя вызовами <span className="font-mono">crc32Update</span>: байты 0..23, затем <span className="font-mono">books[]</span>, затем <span className="font-mono">readers[]</span>.
        </p>
      </div>
    </div>
  );
}
