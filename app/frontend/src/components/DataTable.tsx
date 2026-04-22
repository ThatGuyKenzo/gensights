import { useState, useMemo } from "react";
import { parseMarkdownTable } from "../utils/tableParser";
import { renderInline } from "../utils/inlineMarkdown";

interface DataTableProps {
  raw: string;
}

function isNegativeValue(cell: string): boolean {
  const trimmed = cell.trim();
  if (trimmed.startsWith("-")) return true;
  if (trimmed.startsWith("(") && trimmed.endsWith(")")) return true;
  if (trimmed.startsWith("$(") || trimmed.startsWith("-$")) return true;
  return false;
}

function isVarianceCell(cell: string): boolean {
  const trimmed = cell.trim();
  // Match numeric-looking cells (numbers, $, %, pp, ×, negatives in parens)
  return /^[\-\(]?[\$]?\-?\d[\d,\.]*%?\)?(pp|%|×)?$/i.test(trimmed);
}

function parseSortValue(cell: string): number | null {
  const trimmed = cell.trim();
  const negated = trimmed.startsWith("(") && trimmed.endsWith(")");
  const stripped = trimmed.replace(/[()$,\s×]/g, "").replace(/%$/, "").replace(/pp$/i, "");
  const n = parseFloat(stripped);
  if (!Number.isFinite(n)) return null;
  return negated ? -Math.abs(n) : n;
}

type SortDir = "asc" | "desc";

export default function DataTable({ raw }: DataTableProps) {
  const data = parseMarkdownTable(raw);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const sortedRows = useMemo(() => {
    if (!data || sortCol === null) return data?.rows ?? [];
    const rows = [...data.rows];
    rows.sort((a, b) => {
      const av = a[sortCol] ?? "";
      const bv = b[sortCol] ?? "";
      const an = parseSortValue(av);
      const bn = parseSortValue(bv);
      let cmp: number;
      if (an !== null && bn !== null) cmp = an - bn;
      else cmp = av.localeCompare(bv, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
    return rows;
  }, [data, sortCol, sortDir]);

  if (!data) {
    return <pre className="text-xs text-gray-600 whitespace-pre-wrap">{raw}</pre>;
  }

  const onHeaderClick = (i: number) => {
    if (sortCol === i) {
      if (sortDir === "asc") {
        setSortDir("desc");
      } else {
        setSortCol(null);
        setSortDir("asc");
      }
    } else {
      setSortCol(i);
      setSortDir("asc");
    }
  };

  return (
    <div className="w-full overflow-x-auto my-2 rounded-lg border border-gray-200">
      <table className="bg-white w-full text-sm">
        <thead>
          <tr className="bg-[#472F7A]">
            {data.headers.map((h, i) => {
              const active = sortCol === i;
              const arrow = active ? (sortDir === "asc" ? "▲" : "▼") : "";
              return (
                <th
                  key={i}
                  onClick={() => onHeaderClick(i)}
                  className={[
                    "text-white uppercase text-xs px-3 py-2.5 text-left font-semibold tracking-wide cursor-pointer select-none hover:bg-[#5A3E96]",
                    active ? "bg-[#5A3E96]" : "",
                  ].join(" ")}
                >
                  <span className="inline-flex items-center gap-1">
                    {renderInline(h, `h-${i}`)}
                    {arrow && <span className="text-[10px]">{arrow}</span>}
                  </span>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, ri) => (
            <tr
              key={ri}
              className={ri % 2 === 0 ? "bg-white" : "bg-gray-50"}
            >
              {row.map((cell, ci) => {
                const numeric = isVarianceCell(cell);
                const negative = isNegativeValue(cell);
                return (
                  <td
                    key={ci}
                    className={[
                      "px-3 py-2 border-t border-gray-200 text-sm",
                      ci > 0 && numeric ? "text-right" : "text-left",
                      ci === 0 ? "text-gray-900 font-medium" : negative ? "text-red-600" : "text-gray-800",
                    ].join(" ")}
                  >
                    {renderInline(cell, `c-${ri}-${ci}`)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
