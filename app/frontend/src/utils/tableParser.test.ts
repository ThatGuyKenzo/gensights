import { describe, it, expect } from "vitest";
import {
  parseMarkdownTable,
  isChartRequest,
  detectChartType,
  splitOnTables,
} from "./tableParser";

const SIMPLE_TABLE = `| Brand | Revenue | Margin |
| --- | --- | --- |
| Oreo | $500M | 35% |
| Cadbury | $320M | 28% |`;

describe("parseMarkdownTable", () => {
  it("parses headers and rows", () => {
    const result = parseMarkdownTable(SIMPLE_TABLE);
    expect(result).not.toBeNull();
    expect(result!.headers).toEqual(["Brand", "Revenue", "Margin"]);
    expect(result!.rows).toHaveLength(2);
    expect(result!.rows[0]).toEqual(["Oreo", "$500M", "35%"]);
  });

  it("returns null for non-table string", () => {
    expect(parseMarkdownTable("just some text")).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(parseMarkdownTable("")).toBeNull();
  });

  it("trims whitespace from cells", () => {
    const raw = `| A  |  B  |\n| --- | --- |\n|  val1  |  val2  |`;
    const result = parseMarkdownTable(raw);
    expect(result!.rows[0]).toEqual(["val1", "val2"]);
  });
});

describe("isChartRequest", () => {
  it("returns true for 'chart'", () => {
    expect(isChartRequest("show me a chart of brand revenue")).toBe(true);
  });

  it("returns true for 'plot'", () => {
    expect(isChartRequest("Plot Digital vs TV ROI for Ritz")).toBe(true);
  });

  it("returns true for 'graph'", () => {
    expect(isChartRequest("graph the fill rate by region")).toBe(true);
  });

  it("returns true for 'visuali' prefix", () => {
    expect(isChartRequest("Visualize the marketing spend")).toBe(true);
  });

  it("returns true for 'show me a'", () => {
    expect(isChartRequest("Show me a breakdown by brand")).toBe(true);
  });

  it("returns false for plain data question", () => {
    expect(isChartRequest("Oreo P&L for Q1 2025")).toBe(false);
  });

  it("is case-insensitive", () => {
    expect(isChartRequest("CHART of revenue")).toBe(true);
  });
});

describe("detectChartType", () => {
  it("returns line for quarterly time series", () => {
    const data = {
      headers: ["Quarter", "Revenue"],
      rows: [["Q1 2025", "500"], ["Q2 2025", "520"]],
    };
    expect(detectChartType(data)).toBe("line");
  });

  it("returns line for year labels", () => {
    const data = {
      headers: ["Year", "Revenue"],
      rows: [["2024", "500"], ["2025", "550"]],
    };
    expect(detectChartType(data)).toBe("line");
  });

  it("returns line for month names", () => {
    const data = {
      headers: ["Month", "Revenue"],
      rows: [["Jan", "100"], ["Feb", "120"]],
    };
    expect(detectChartType(data)).toBe("line");
  });

  it("returns bar for brand comparison", () => {
    const data = {
      headers: ["Brand", "Revenue"],
      rows: [["Oreo", "500"], ["Cadbury", "320"]],
    };
    expect(detectChartType(data)).toBe("bar");
  });
});

describe("splitOnTables", () => {
  it("splits prose and table segments", () => {
    const content = `Here is the data:\n\n${SIMPLE_TABLE}\n\nAnd that's the summary.`;
    const segments = splitOnTables(content);
    expect(segments.length).toBe(3);
    expect(segments[0].type).toBe("prose");
    expect(segments[1].type).toBe("table");
    expect(segments[2].type).toBe("prose");
  });

  it("returns single prose segment for no-table content", () => {
    const segments = splitOnTables("just some text");
    expect(segments).toHaveLength(1);
    expect(segments[0].type).toBe("prose");
  });

  it("returns single table segment for pure table", () => {
    const segments = splitOnTables(SIMPLE_TABLE);
    expect(segments).toHaveLength(1);
    expect(segments[0].type).toBe("table");
  });
});
