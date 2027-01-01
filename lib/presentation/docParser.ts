import fs from "node:fs";
import path from "node:path";
import {
  ArchLayerId,
  DefenceDemoStep,
  DefenceMaterial,
  DefenceQAItem,
  FileSummaryDoc,
  InvalidInputCase,
  ParsedFunction,
  PresentationPayload,
  RehearsalCard,
} from "./types";

const PROJECT_DIR = path.join(process.cwd(), "Project-1");
const MANPAGE_PATH = path.join(PROJECT_DIR, "MANPAGE_RU.md");
const DEFENCE_PATH = path.join(PROJECT_DIR, "DEFENCE_RU.md");

function fileToLayer(file: string): ArchLayerId {
  if (file.includes("guiApp.h")) return "bridge";
  if (file.startsWith("src/gui/")) return "gui";
  if (file.includes("fileStorage")) return "storage";
  if (file.includes("textUtils")) return "utils";
  if (file.includes("dataTypes")) return "types";
  return "core";
}

function slugifyFuncId(file: string, heading: string): string {
  const cleanFile = file.replace(/[^a-zA-Z0-9]+/g, "_");
  const cleanName = heading.replace(/[^a-zA-Z0-9_:]+/g, "_").replace(/^_+|_+$/g, "");
  return `${cleanFile}__${cleanName}`;
}

function extractBaseName(heading: string): string {
  return heading.replace(/\s*\([^)]*\)\s*$/, "").trim();
}

function extractBacktickTokens(text: string): string[] {
  if (!text) return [];
  const matches = Array.from(text.matchAll(/`([^`]+)`/g));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const token = m[1].trim();
    if (token && !seen.has(token)) {
      seen.add(token);
      out.push(token);
    }
  }
  return out;
}

function parseManpage(): {
  functions: ParsedFunction[];
  fileSummaries: FileSummaryDoc[];
} {
  const raw = fs.readFileSync(MANPAGE_PATH, "utf8").replace(/\r\n/g, "\n");
  const refStart = raw.indexOf("# Справочник по функциям");
  const refBody = refStart >= 0 ? raw.slice(refStart) : raw;

  const functions: ParsedFunction[] = [];
  const fileSummaries: FileSummaryDoc[] = [];

  // Split by H2 sections (`## ...`)
  const h2Matches = Array.from(refBody.matchAll(/^## (.+)$/gm));

  for (let i = 0; i < h2Matches.length; i++) {
    const sectionTitle = h2Matches[i][1].trim();
    if (!sectionTitle.startsWith("src/")) {
      continue; // Skip "## Существующие библиотечные функции"
    }
    const startIdx = (h2Matches[i].index ?? 0) + h2Matches[i][0].length;
    const endIdx = i + 1 < h2Matches.length ? (h2Matches[i + 1].index ?? refBody.length) : refBody.length;
    const sectionText = refBody.slice(startIdx, endIdx).trim();

    const layer = fileToLayer(sectionTitle);
    const h3Matches = Array.from(sectionText.matchAll(/^### (.+)$/gm));
    const overviewEnd = h3Matches.length > 0 ? (h3Matches[0].index ?? sectionText.length) : sectionText.length;
    const overview = sectionText.slice(0, overviewEnd).trim();

    let countInFile = 0;

    for (let j = 0; j < h3Matches.length; j++) {
      const funcHeading = h3Matches[j][1].trim();
      const fStart = (h3Matches[j].index ?? 0) + h3Matches[j][0].length;
      const fEnd = j + 1 < h3Matches.length ? (h3Matches[j + 1].index ?? sectionText.length) : sectionText.length;
      const block = sectionText.slice(fStart, fEnd).trim();

      // Extract C++ code signature block
      let signature = "";
      let afterSig = block;
      const codeMatch = block.match(/^```cpp\n([\s\S]*?)```/);
      if (codeMatch) {
        signature = codeMatch[1].trim();
        afterSig = block.slice(codeMatch[0].length).trim();
      }

      // Split into labeled subsections
      type SectionLabel =
        | "Параметры."
        | "Результат."
        | "Ошибки."
        | "Побочные эффекты."
        | "Вызывает."
        | "Вызывается из."
        | "Пример.";

      const labelPattern =
        /^(Параметры\.|Результат\.|Ошибки\.|Побочные эффекты\.|Вызывает\.|Вызывается из\.|Пример\.)/gm;
      const labelMatches = Array.from(afterSig.matchAll(labelPattern));

      const summaryEnd =
        labelMatches.length > 0 ? (labelMatches[0].index ?? afterSig.length) : afterSig.length;
      const summary = afterSig.slice(0, summaryEnd).trim();

      const fields: Record<SectionLabel, string> = {
        "Параметры.": "",
        "Результат.": "",
        "Ошибки.": "",
        "Побочные эффекты.": "",
        "Вызывает.": "",
        "Вызывается из.": "",
        "Пример.": "",
      };

      for (let k = 0; k < labelMatches.length; k++) {
        const label = labelMatches[k][1] as SectionLabel;
        const lStart = (labelMatches[k].index ?? 0) + labelMatches[k][0].length;
        const lEnd =
          k + 1 < labelMatches.length ? (labelMatches[k + 1].index ?? afterSig.length) : afterSig.length;
        fields[label] = afterSig.slice(lStart, lEnd).trim();
      }

      countInFile += 1;
      functions.push({
        id: slugifyFuncId(sectionTitle, funcHeading),
        name: funcHeading,
        baseName: extractBaseName(funcHeading),
        file: sectionTitle,
        layer,
        signature,
        summary,
        parameters: fields["Параметры."],
        returns: fields["Результат."],
        errors: fields["Ошибки."],
        sideEffects: fields["Побочные эффекты."],
        callsRaw: fields["Вызывает."],
        calledByRaw: fields["Вызывается из."],
        calls: extractBacktickTokens(fields["Вызывает."]),
        calledBy: extractBacktickTokens(fields["Вызывается из."]),
        example: fields["Пример."],
      });
    }

    fileSummaries.push({
      file: sectionTitle,
      layer,
      overview,
      functionCount: countInFile,
    });
  }

  return { functions, fileSummaries };
}

function sliceSection(text: string, heading: string, nextHeadingPrefix?: RegExp): string {
  const idx = text.indexOf(heading);
  if (idx < 0) return "";
  const after = text.slice(idx + heading.length);
  if (!nextHeadingPrefix) return after.trim();
  const next = after.search(nextHeadingPrefix);
  return (next >= 0 ? after.slice(0, next) : after).trim();
}

function resolveCodeRefs(tokens: string[], functions: ParsedFunction[]): string[] {
  const exactSet = new Set(functions.map((f) => f.name));
  const baseToFull = new Map<string, string>();
  for (const f of functions) {
    if (!baseToFull.has(f.baseName)) {
      baseToFull.set(f.baseName, f.name);
    }
  }

  const out: string[] = [];
  const seen = new Set<string>();
  for (const rawTok of tokens) {
    const clean = rawTok.replace(/\(\)$/, "").trim();
    const resolved = exactSet.has(clean)
      ? clean
      : baseToFull.get(clean) ?? null;
    if (resolved && !seen.has(resolved)) {
      seen.add(resolved);
      out.push(resolved);
    }
  }
  return out;
}

function parseDefence(functions: ParsedFunction[]): DefenceMaterial {
  const raw = fs.readFileSync(DEFENCE_PATH, "utf8").replace(/\r\n/g, "\n");

  // 1. Parse 15 live demo steps from ### 6.2. Порядок показа (4-column markdown table)
  const demoBlock = sliceSection(raw, "### 6.2. Порядок показа", /\n### 6\.3\./);
  const demoSteps: DefenceDemoStep[] = [];
  for (const line of demoBlock.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    if (trimmed.includes("---") || trimmed.includes("| Шаг |")) continue;
    const cols = trimmed
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cols.length >= 4 && /^\d+$/.test(cols[0])) {
      const num = Number.parseInt(cols[0], 10);
      const actionClean = cols[1];
      const expectedClean = cols[2];
      const refs = resolveCodeRefs(extractBacktickTokens(cols[3]), functions);
      demoSteps.push({
        number: num,
        titleRu: actionClean,
        actionRu: cols[1],
        expectedResultRu: expectedClean,
        codeRefs: refs,
      });
    }
  }

  // 2. Parse 7 invalid input cases from ### 6.3. Отклоняемый ввод, если попросят (2-column markdown table)
  const invalidBlock = sliceSection(raw, "### 6.3. Отклоняемый ввод, если попросят", /\n### 6\.4\./);
  const invalidCases: InvalidInputCase[] = [];
  for (const line of invalidBlock.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|")) continue;
    if (trimmed.includes("---") || trimmed.includes("| Ввод |")) continue;
    const cols = trimmed
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cols.length >= 2) {
      const inputTokens = extractBacktickTokens(cols[0]);
      const scenarioClean = cols[0];
      const expectedClean = cols[1].replace(/^"|"$/g, "");
      invalidCases.push({
        scenarioRu: scenarioClean,
        inputExample: inputTokens.join(" / ") || scenarioClean,
        expectedError: expectedClean,
        checkedBy: cols[0].includes("ISBN")
          ? "libraryCheckIsbn / isValidIsbn13"
          : cols[0].includes("год")
            ? "parseIntText / validateBookFields"
            : cols[0].includes("цена")
              ? "parsePrice / validateBookFields"
              : cols[0].includes("выдача")
                ? "validateReaderFields / validateReaderLoan"
                : cols[0].includes("Удалить")
                  ? "libraryDeleteBook / bookHolder"
                  : cols[0].includes("Delete by")
                    ? "libraryDeleteBooksBy"
                    : "validateReaderFields",
      });
    }
  }

  // 3. Parse Q&A sections 8.1, 8.2, 8.3, 8.4, and 9
  const qaCategories: { id: string; marker: string; next: RegExp; titleRu: string }[] = [
    { id: "task", marker: "### 8.1. Вопросы прямо по заданию", next: /\n### 8\.2\./, titleRu: "Прямо по заданию" },
    { id: "tricky", marker: "### 8.2. Вопросы с подвохом", next: /\n### 8\.3\./, titleRu: "Вопросы с подвохом" },
    { id: "files", marker: "### 8.3. Файлы и восстановление", next: /\n### 8\.4\./, titleRu: "Файлы и восстановление" },
    { id: "arch", marker: "### 8.4. Архитектура", next: /\n## 9\./, titleRu: "Архитектура" },
    { id: "extra", marker: "## 9. Дополнительные вопросы", next: /\n## 10\./, titleRu: "Дополнительные вопросы" },
  ];

  const qaItems: DefenceQAItem[] = [];
  let qaIdx = 0;

  for (const cat of qaCategories) {
    const block = sliceSection(raw, cat.marker, cat.next);
    if (!block) continue;

    const qMatches = Array.from(block.matchAll(/^\*\*(.+?)\*\*\s*$/gm));
    for (let i = 0; i < qMatches.length; i++) {
      const questionRu = qMatches[i][1].trim();
      const aStart = (qMatches[i].index ?? 0) + qMatches[i][0].length;
      const aEnd = i + 1 < qMatches.length ? (qMatches[i + 1].index ?? block.length) : block.length;
      const answerRu = block
        .slice(aStart, aEnd)
        .replace(/\n(?=[а-яА-Яa-zA-Z`"(])/g, " ")
        .trim();
      qaIdx += 1;
      qaItems.push({
        id: `qa-${qaIdx}`,
        categoryId: cat.id,
        categoryTitleRu: cat.titleRu,
        questionRu,
        answerRu,
        codeRefs: resolveCodeRefs(extractBacktickTokens(answerRu), functions).slice(0, 6),
      });
    }
  }

  // 4. Parse 6 verbatim rehearsal answers from ## 10. Шесть ответов для дословной репетиции
  const rehearsalBlock = sliceSection(raw, "## 10. Шесть ответов для дословной репетиции");
  const rehearsalCards: RehearsalCard[] = [];
  const itemMatches = Array.from(
    rehearsalBlock.matchAll(/^(\d+)\.\s+\*\*(.+?)\*\*\s*([\s\S]*?)(?=\n\d+\.\s+\*\*|(?![\s\S]))/gm)
  );
  for (const m of itemMatches) {
    const num = m[1];
    const topicRu = m[2].replace(/\.$/, "").trim();
    const scriptRu = m[3].replace(/\n\s+/g, " ").trim();
    if (topicRu && scriptRu) {
      rehearsalCards.push({
        id: `reh-${num}`,
        topicRu,
        scriptRu,
      });
    }
  }

  for (const qa of qaItems) {
    if (qa.questionRu === "Как управляется память?") {
      qa.answerRu +=
        " Записи и представления хранятся в массивах фиксированного размера. По данным Massif из отчёта, во время сортировки куча не растёт, а при загрузке кратковременно выделяются два файловых буфера, 8 192 и 4 096 байт.";
    }
  }

  qaIdx += 1;
  qaItems.push({
    id: "qa-" + qaIdx,
    categoryId: "arch",
    categoryTitleRu: "Архитектура",
    questionRu: "Почему линейный поиск, а не хэш-таблица или B-дерево?",
    answerRu:
      "База имеет фиксированный предел: 1000 книг и 1000 читателей, вся структура Library занимает 276 016 байт. Записи лежат подряд, а виды BookView и ReaderView хранят только индексы. Поиск, сортировка и обновление представлений не выделяют память под записи и индексы, для текста фильтров используется std::string. По данным Massif, при загрузке кратковременно выделяются два файловых буфера, 8 192 и 4 096 байт.",
    codeRefs: [],
  });

  qaIdx += 1;
  qaItems.push({
    id: "qa-" + qaIdx,
    categoryId: "files",
    categoryTitleRu: "Файлы и восстановление",
    questionRu: "Что означает WAL в названии журнала на сайте?",
    answerRu:
      "WAL (write-ahead log) означает журнал с упреждающей записью. Перед файлами данных `librarySave` записывает в `library.journal` полный снимок обоих массивов и сбрасывает его на диск. Если сохранение прервалось, `recoverJournal` записывает оба файла из целого журнала. Если сам журнал неполный или повреждённый, он удаляется целиком, и прежние файлы данных остаются без изменений.\nПо-английски: the journal is a write-ahead log: it is written before the data files, so an interrupted save can be finished or discarded as a whole.",
    codeRefs: resolveCodeRefs(["librarySave", "recoverJournal"], functions),
  });

  for (const card of rehearsalCards) {
    if (card.topicRu === "История git") {
      card.scriptRu =
        "В папке проекта `C:\\Users\\Admin\\Ind_proj_93642` нет `.git`. Согласно отчёту, работа над исходным кодом шла с 13.10.2026 по 19.12.2026: 378 коммитов в 26 разных дней. Поздние изменения после архивирования репозитория не учитываются. История не прилагается, потому что на сдачу можно передать не больше 3 файлов и в архиве проекта нет папки `.git`.";
    }
  }

  return {
    demoSteps,
    invalidCases,
    qaItems,
    rehearsalCards,
  };
}

let cachedPayload: PresentationPayload | null = null;

export function getPresentationPayload(): PresentationPayload {
  if (cachedPayload) {
    return cachedPayload;
  }

  const { functions, fileSummaries } = parseManpage();
  const defence = parseDefence(functions);

  cachedPayload = {
    functions,
    fileSummaries,
    defence,
    stats: {
      totalFiles: 10,
      totalLinesOfCode: 2862,
      totalFunctionsInManpage: functions.length,
      cppFunctionDefs: 152,
      libraryMemoryBytes: 276 * 1024,
    },
  };
  return cachedPayload;
}
