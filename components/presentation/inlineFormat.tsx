"use client";

import React from "react";

/**
 * Renders inline markdown backticks (`code`) and bold (**text**) into clean JSX
 * so raw markdown syntax never leaks into Russian presentation cards or inspectors.
 */
export function renderInlineFormatted(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="font-mono text-[0.9em] text-sky-200 bg-slate-900/90 border border-slate-700/70 px-1 py-0.5 rounded"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders multiline text that may contain fenced ```cpp blocks or inline backticks/bold.
 */
export function renderFormattedBlock(text: string): React.ReactNode {
  if (!text) return null;
  const blocks = text.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, idx) => {
    if (block.startsWith("```") && block.endsWith("```")) {
      const code = block
        .replace(/^```[a-zA-Z0-9_-]*\n?/, "")
        .replace(/\n?```$/, "")
        .trim();
      return (
        <pre
          key={idx}
          className="my-2 p-2.5 rounded bg-slate-950 border border-slate-800 text-emerald-300 font-mono text-[11px] overflow-x-auto leading-relaxed whitespace-pre"
        >
          <code>{code}</code>
        </pre>
      );
    }
    return (
      <span key={idx} className="whitespace-pre-line">
        {renderInlineFormatted(block)}
      </span>
    );
  });
}
