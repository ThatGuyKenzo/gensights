import type { TableData } from "../types";

export type ContentSegment =
  | { type: "prose"; text: string }
  | { type: "table"; text: string };

export function splitOnTables(content: string): ContentSegment[] {
  const lines = content.split("\n");
  const segments: ContentSegment[] = [];
  let buffer: string[] = [];
  let inTable = false;

  const flush = (asTable: boolean) => {
    const text = buffer.join("\n").trim();
    if (text) {
      segments.push(asTable ? { type: "table", text } : { type: "prose", text });
    }
    buffer = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isPipeLine = line.trim().startsWith("|");

    if (isPipeLine) {
      if (!inTable) {
        flush(false);
        inTable = true;
      }
      buffer.push(line);
    } else {
      if (inTable) {
        const hasSeparator = buffer.some((l) => /\|\s*[-:]+\s*\|/.test(l));
        flush(hasSeparator);
        inTable = false;
      }
      buffer.push(line);
    }
  }

  if (inTable) {
    const hasSeparator = buffer.some((l) => /\|\s*[-:]+\s*\|/.test(l));
    flush(hasSeparator);
  } else {
    flush(false);
  }

  return segments.filter((s) => s.text.trim().length > 0);
}

export function parseMarkdownTable(raw: string): TableData | null {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.startsWith("|"));

  if (lines.length < 3) return null;

  const separatorIndex = lines.findIndex((l) => /\|\s*[-:]+\s*\|/.test(l));
  if (separatorIndex < 1) return null;

  const parseRow = (line: string): string[] =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());

  const headers = parseRow(lines[0]);
  const rows = lines
    .slice(separatorIndex + 1)
    .filter((l) => l.includes("|"))
    .map(parseRow);

  if (headers.length === 0 || rows.length === 0) return null;

  return { headers, rows };
}

const TIME_PATTERN = /\b(Q[1-4]|20\d{2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/i;

export function detectChartType(data: TableData): "bar" | "line" {
  const firstColValues = data.rows.map((r) => r[0] ?? "");
  const isTimeSeries = firstColValues.some((v) => TIME_PATTERN.test(v));
  return isTimeSeries ? "line" : "bar";
}

const CHART_KEYWORDS = ["chart", "plot", "graph", "visuali", "show me a"];

export function isChartRequest(message: string): boolean {
  const lower = message.toLowerCase();
  return CHART_KEYWORDS.some((kw) => lower.includes(kw));
}
