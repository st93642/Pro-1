import React from "react";

type TokenKind =
  | "plain"
  | "comment"
  | "string"
  | "preproc"
  | "keyword"
  | "type"
  | "number"
  | "call";

interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  "auto",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "const_cast",
  "constexpr",
  "continue",
  "default",
  "delete",
  "do",
  "else",
  "enum",
  "explicit",
  "extern",
  "false",
  "for",
  "if",
  "inline",
  "long",
  "namespace",
  "new",
  "noexcept",
  "nullptr",
  "operator",
  "private",
  "protected",
  "public",
  "reinterpret_cast",
  "return",
  "short",
  "signed",
  "sizeof",
  "static",
  "static_cast",
  "struct",
  "switch",
  "template",
  "this",
  "throw",
  "true",
  "try",
  "typedef",
  "typename",
  "unsigned",
  "using",
  "virtual",
  "while",
]);

const TYPES = new Set([
  "bool",
  "char",
  "double",
  "float",
  "int",
  "int32_t",
  "int64_t",
  "size_t",
  "uint32_t",
  "uint64_t",
  "void",
  "FILE",
  "std",
  "string",
  "vector",
  "Date",
  "Range",
  "DateRange",
  "Book",
  "Reader",
  "Loan",
  "Library",
  "BookView",
  "ReaderView",
  "BookFilter",
  "ReaderFilter",
  "BookSortKey",
  "ReaderSortKey",
  "Genre",
  "PaneId",
  "Modal",
  "RecordPage",
  "RecordDialog",
  "PaneInfo",
  "ColumnSpec",
  "FieldSpec",
  "ImGui",
  "ImGuiID",
  "ImGuiTableFlags",
  "ImGuiTableSortSpecs",
  "ImGuiListClipper",
  "ImVec2",
  "GLFWwindow",
]);

const TOKEN_CLASSES: Record<TokenKind, string> = {
  plain: "text-slate-200",
  comment: "text-slate-500",
  string: "text-emerald-300",
  preproc: "text-fuchsia-300",
  keyword: "text-sky-400",
  type: "text-cyan-300",
  number: "text-amber-300",
  call: "text-indigo-300",
};

function isIdentStart(ch: string): boolean {
  return (ch >= "a" && ch <= "z") || (ch >= "A" && ch <= "Z") || ch === "_";
}

function isIdentChar(ch: string): boolean {
  return isIdentStart(ch) || (ch >= "0" && ch <= "9");
}

function isDigit(ch: string): boolean {
  return ch >= "0" && ch <= "9";
}

export function tokenizeCppLines(code: string): Token[][] {
  const lines = code.split("\n");
  const result: Token[][] = [];
  let inBlockComment = false;

  for (const line of lines) {
    const tokens: Token[] = [];
    const n = line.length;
    let i = 0;

    const push = (kind: TokenKind, text: string) => {
      if (!text) return;
      const prev = tokens[tokens.length - 1];
      if (prev && prev.kind === kind) {
        prev.text += text;
      } else {
        tokens.push({ kind, text });
      }
    };

    if (!inBlockComment && /^\s*#/.test(line)) {
      push("preproc", line);
      result.push(tokens);
      continue;
    }

    while (i < n) {
      if (inBlockComment) {
        const end = line.indexOf("*/", i);
        if (end === -1) {
          push("comment", line.slice(i));
          i = n;
        } else {
          push("comment", line.slice(i, end + 2));
          i = end + 2;
          inBlockComment = false;
        }
        continue;
      }

      const ch = line[i];
      const next = i + 1 < n ? line[i + 1] : "";

      if (ch === "/" && next === "/") {
        push("comment", line.slice(i));
        break;
      }
      if (ch === "/" && next === "*") {
        const end = line.indexOf("*/", i + 2);
        if (end === -1) {
          push("comment", line.slice(i));
          inBlockComment = true;
          break;
        }
        push("comment", line.slice(i, end + 2));
        i = end + 2;
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        while (j < n) {
          if (line[j] === "\\" && j + 1 < n) {
            j += 2;
            continue;
          }
          if (line[j] === quote) {
            j++;
            break;
          }
          j++;
        }
        push("string", line.slice(i, j));
        i = j;
        continue;
      }

      if (isDigit(ch) || (ch === "." && isDigit(next))) {
        let j = i;
        if (ch === "0" && (next === "x" || next === "X")) {
          j += 2;
          while (j < n && /[0-9a-fA-F']/.test(line[j])) j++;
        } else {
          while (j < n && /[0-9.eE+-]/.test(line[j])) {
            if ((line[j] === "+" || line[j] === "-") && line[j - 1] !== "e" && line[j - 1] !== "E") {
              break;
            }
            j++;
          }
        }
        while (j < n && /[uUlLfF]/.test(line[j])) j++;
        push("number", line.slice(i, j));
        i = j;
        continue;
      }

      if (isIdentStart(ch)) {
        let j = i + 1;
        while (j < n && isIdentChar(line[j])) j++;
        const word = line.slice(i, j);
        let k = j;
        while (k < n && (line[k] === " " || line[k] === "\t")) k++;
        const isCall = k < n && line[k] === "(";

        if (KEYWORDS.has(word)) {
          push("keyword", word);
        } else if (TYPES.has(word)) {
          push("type", word);
        } else if (isCall) {
          push("call", word);
        } else {
          push("plain", word);
        }
        i = j;
        continue;
      }

      push("plain", ch);
      i++;
    }

    result.push(tokens);
  }

  return result;
}

export function renderHighlightedTokens(tokens: Token[]): React.ReactNode {
  if (tokens.length === 0) return " ";
  return tokens.map((tok, idx) =>
    tok.kind === "plain" ? (
      <React.Fragment key={idx}>{tok.text}</React.Fragment>
    ) : (
      <span key={idx} className={TOKEN_CLASSES[tok.kind]}>
        {tok.text}
      </span>
    )
  );
}
