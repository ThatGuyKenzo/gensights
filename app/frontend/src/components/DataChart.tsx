import DataTable from "./DataTable";
import { detectChartType } from "../utils/tableParser";
import type { TableData } from "../types";

interface DataChartProps {
  data: TableData;
  raw: string;
}

function parseNumeric(cell: string): number | null {
  if (!cell) return null;
  const cleaned = cell.replace(/[$,\s×]/g, "").replace(/%$/, "");
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : null;
}

function niceMax(v: number): number {
  if (v === 0) return 1;
  const exp = Math.floor(Math.log10(Math.abs(v)));
  const pow = Math.pow(10, exp);
  const frac = v / pow;
  let nice: number;
  if (frac <= 1) nice = 1;
  else if (frac <= 2) nice = 2;
  else if (frac <= 5) nice = 5;
  else nice = 10;
  return nice * pow;
}

export default function DataChart({ data, raw }: DataChartProps) {
  const type = detectChartType(data);
  const labels = data.rows.map((r) => r[0] ?? "");
  const seriesNames = data.headers.slice(1);

  const series = seriesNames.map((_, si) =>
    data.rows.map((r) => parseNumeric(r[si + 1] ?? ""))
  );

  const allValid = series.every((s) => s.every((v) => v !== null));
  if (!allValid || series.length === 0 || labels.length === 0) {
    return <DataTable raw={raw} />;
  }

  const flat = series.flat() as number[];
  const rawMax = Math.max(...flat, 0);
  const rawMin = Math.min(...flat, 0);
  const max = niceMax(rawMax);
  const min = rawMin < 0 ? -niceMax(Math.abs(rawMin)) : 0;
  const range = max - min || 1;

  const width = 640;
  const height = 280;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 24;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const colors = ["#472F7A", "#7B4FA0", "#B088D4", "#DC2626", "#F59E0B", "#059669"];
  const yToPx = (v: number) => padTop + plotH - ((v - min) / range) * plotH;
  const ticks = 4;
  const tickVals = Array.from({ length: ticks + 1 }, (_, i) => min + (range * i) / ticks);

  const formatTick = (v: number): string => {
    const abs = Math.abs(v);
    if (abs >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
    if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
    if (abs < 1 && abs > 0) return v.toFixed(2);
    return v.toFixed(0);
  };

  return (
    <div className="w-full my-2 rounded-lg bg-white border border-gray-200 p-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {/* Y grid + labels */}
        {tickVals.map((v, i) => {
          const y = yToPx(v);
          return (
            <g key={`t-${i}`}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#E5E7EB" strokeWidth={1} />
              <text x={padLeft - 6} y={y + 4} fontSize={10} fill="#6B7280" textAnchor="end">
                {formatTick(v)}
              </text>
            </g>
          );
        })}

        {/* Zero line */}
        {min < 0 && (
          <line x1={padLeft} y1={yToPx(0)} x2={width - padRight} y2={yToPx(0)} stroke="#374151" strokeWidth={1} />
        )}

        {type === "bar" ? (
          (() => {
            const groupCount = labels.length;
            const seriesCount = series.length;
            const groupW = plotW / groupCount;
            const barW = Math.max(2, (groupW * 0.7) / seriesCount);
            return labels.flatMap((_, li) =>
              series.map((s, si) => {
                const v = s[li] as number;
                const x = padLeft + groupW * li + groupW * 0.15 + barW * si;
                const y0 = yToPx(0);
                const y1 = yToPx(v);
                const top = Math.min(y0, y1);
                const h = Math.abs(y1 - y0);
                return (
                  <rect
                    key={`b-${li}-${si}`}
                    x={x}
                    y={top}
                    width={barW}
                    height={h}
                    fill={colors[si % colors.length]}
                    rx={2}
                  />
                );
              })
            );
          })()
        ) : (
          series.map((s, si) => {
            const groupW = plotW / labels.length;
            const points = s.map((v, li) => {
              const x = padLeft + groupW * li + groupW / 2;
              const y = yToPx(v as number);
              return `${x},${y}`;
            });
            return (
              <g key={`line-${si}`}>
                <polyline
                  points={points.join(" ")}
                  fill="none"
                  stroke={colors[si % colors.length]}
                  strokeWidth={2}
                />
                {s.map((v, li) => {
                  const x = padLeft + groupW * li + groupW / 2;
                  const y = yToPx(v as number);
                  return (
                    <circle key={`pt-${si}-${li}`} cx={x} cy={y} r={3} fill={colors[si % colors.length]} />
                  );
                })}
              </g>
            );
          })
        )}

        {/* X labels */}
        {labels.map((lbl, li) => {
          const groupW = plotW / labels.length;
          const x = padLeft + groupW * li + groupW / 2;
          const y = height - padBottom + 14;
          return (
            <text key={`x-${li}`} x={x} y={y} fontSize={10} fill="#6B7280" textAnchor="middle">
              {lbl.length > 12 ? `${lbl.slice(0, 12)}…` : lbl}
            </text>
          );
        })}

        {/* Legend */}
        {seriesNames.map((name, si) => {
          const x = padLeft + si * 140;
          const y = height - 12;
          return (
            <g key={`lg-${si}`}>
              <rect x={x} y={y - 8} width={10} height={10} rx={2} fill={colors[si % colors.length]} />
              <text x={x + 14} y={y} fontSize={10} fill="#374151">
                {name.length > 18 ? `${name.slice(0, 18)}…` : name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
