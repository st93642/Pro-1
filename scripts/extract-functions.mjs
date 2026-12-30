import fs from "node:fs";
import path from "node:path";

const repoRoot = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
const projectDir = path.join(repoRoot, "Project-1");
const manpagePath = path.join(projectDir, "MANPAGE_RU.md");
const commentsPath = path.join(repoRoot, "lib", "presentation", "functionComments.json");
const outputPath = path.join(repoRoot, "lib", "presentation", "functionSource.json");

function slugifyFuncId(file, heading) {
  const cleanFile = file.replace(/[^a-zA-Z0-9]+/g, "_");
  const cleanName = heading.replace(/[^a-zA-Z0-9_:]+/g, "_").replace(/^_+|_+$/g, "");
  return cleanFile + "__" + cleanName;
}

function normWs(s) {
  return s.replace(/\s+/g, " ").trim();
}

function parseManpage(raw) {
  const text = raw.replace(/\r\n/g, "\n");
  const refStart = text.indexOf("# Справочник по функциям");
  const refBody = refStart >= 0 ? text.slice(refStart) : text;
  const h2Matches = Array.from(refBody.matchAll(/^## (.+)$/gm));
  const funcs = [];

  for (let i = 0; i < h2Matches.length; i++) {
    const file = h2Matches[i][1].trim();
    if (!file.startsWith("src/")) continue;
    const startIdx = h2Matches[i].index + h2Matches[i][0].length;
    const endIdx = i + 1 < h2Matches.length ? h2Matches[i + 1].index : refBody.length;
    const sectionText = refBody.slice(startIdx, endIdx).trim();
    const h3Matches = Array.from(sectionText.matchAll(/^### (.+)$/gm));

    for (let j = 0; j < h3Matches.length; j++) {
      const name = h3Matches[j][1].trim();
      const fStart = h3Matches[j].index + h3Matches[j][0].length;
      const fEnd = j + 1 < h3Matches.length ? h3Matches[j + 1].index : sectionText.length;
      const block = sectionText.slice(fStart, fEnd).trim();
      const m = block.match(/^```cpp\n([\s\S]*?)```/);
      const signature = m ? m[1].trim() : "";
      funcs.push({ id: slugifyFuncId(file, name), file, name, signature });
    }
  }
  return funcs;
}

function findBlockEndLine(lines, startLineIdx) {
  let depth = 0;
  let seenOpen = false;
  let inBlockComment = false;

  for (let i = startLineIdx; i < lines.length; i++) {
    const line = lines[i];
    let inString = false;
    let inChar = false;

    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      const next = line[c + 1];

      if (inBlockComment) {
        if (ch === "*" && next === "/") {
          inBlockComment = false;
          c++;
        }
        continue;
      }
      if (inString) {
        if (ch === "\\") { c++; continue; }
        if (ch === '"') inString = false;
        continue;
      }
      if (inChar) {
        if (ch === "\\") { c++; continue; }
        if (ch === "'") inChar = false;
        continue;
      }
      if (ch === "/" && next === "/") break;
      if (ch === "/" && next === "*") {
        inBlockComment = true;
        c++;
        continue;
      }
      if (ch === '"') { inString = true; continue; }
      if (ch === "'") { inChar = true; continue; }

      if (ch === "{") {
        depth++;
        seenOpen = true;
      } else if (ch === "}") {
        depth--;
        if (seenOpen && depth === 0) return i;
      }
    }
  }
  return -1;
}

function findStructRange(lines, structName) {
  const re = new RegExp("^\\s*(?:struct|class)\\s+" + structName + "\\b");
  for (let i = 0; i < lines.length; i++) {
    if (re.test(lines[i])) {
      const end = findBlockEndLine(lines, i);
      if (end >= i) return [i, end];
    }
  }
  return [0, lines.length - 1];
}

function extractFunction(lines, fn) {
  const sigLines = fn.signature.split("\n").map((l) => normWs(l)).filter(Boolean);
  let searchStart = 0;
  let searchEnd = lines.length - 1;

  if (fn.name.includes("::")) {
    const structName = fn.name.split("::")[0].trim();
    [searchStart, searchEnd] = findStructRange(lines, structName);
  }

  // Case 1: multiple one-line definitions in the signature (e.g. Range::Range, DateRange::DateRange)
  if (sigLines.length > 1 && sigLines.every((l) => l.includes("{") && l.includes("}"))) {
    const matchedIdx = [];
    for (const sl of sigLines) {
      let found = -1;
      for (let i = searchStart; i <= searchEnd; i++) {
        if (normWs(lines[i]) === sl) {
          found = i;
          break;
        }
      }
      if (found < 0) return null;
      matchedIdx.push(found);
    }
    const startIdx = Math.min(...matchedIdx);
    const endIdx = Math.max(...matchedIdx);
    return {
      startLine: startIdx + 1,
      endLine: endIdx + 1,
      code: lines.slice(startIdx, endIdx + 1).join("\n"),
    };
  }

  // Case 2: single function/method/template definition
  const targetSig = normWs(fn.signature);
  for (let i = searchStart; i <= searchEnd; i++) {
    if (!lines[i].trim()) continue;
    // Try combining 1..sigLines.length+1 lines to match signature
    const maxSpan = Math.min(sigLines.length + 1, searchEnd - i + 1);
    for (let span = sigLines.length; span <= maxSpan; span++) {
      const chunk = lines.slice(i, i + span).join(" ");
      const chunkNorm = normWs(chunk);
      if (
        chunkNorm === targetSig ||
        chunkNorm === targetSig + " {" ||
        chunkNorm.startsWith(targetSig + " {") ||
        chunkNorm.startsWith(targetSig + "{")
      ) {
        // Ensure it's a definition, not a forward declaration ending with ';'
        const endSigLine = i + span - 1;
        if (lines[endSigLine].trim().endsWith(";") && !lines[endSigLine].includes("{")) {
          continue;
        }
        const endIdx = findBlockEndLine(lines, i);
        if (endIdx >= i) {
          return {
            startLine: i + 1,
            endLine: endIdx + 1,
            code: lines.slice(i, endIdx + 1).join("\n"),
          };
        }
      }
    }
  }
  return null;
}

const funcs = parseManpage(fs.readFileSync(manpagePath, "utf8"));
const comments = fs.existsSync(commentsPath)
  ? JSON.parse(fs.readFileSync(commentsPath, "utf8"))
  : {};

const fileCache = new Map();
const out = {};
const missing = [];

for (const fn of funcs) {
  if (!fileCache.has(fn.file)) {
    const abs = path.join(projectDir, fn.file);
    const raw = fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n");
    fileCache.set(fn.file, raw.split("\n"));
  }
  const lines = fileCache.get(fn.file);
  const extracted = extractFunction(lines, fn);
  if (!extracted) {
    missing.push(fn);
    continue;
  }
  out[fn.id] = {
    file: fn.file,
    startLine: extracted.startLine,
    endLine: extracted.endLine,
    code: extracted.code,
    comments: comments[fn.id] ?? {},
  };
}

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(out, null, 2) + "\n", "utf8");

console.log(`Matched ${Object.keys(out).length} / ${funcs.length} functions.`);
if (missing.length > 0) {
  console.error("Missing functions:");
  for (const m of missing) console.error(" -", m.id, "|", m.file, "|", m.name, "|", m.signature);
  process.exitCode = 1;
}
