import DataTable from "./DataTable";
import DataChart from "./DataChart";
import { splitOnTables, parseMarkdownTable, isChartRequest } from "../utils/tableParser";
import type { Message, MessageBlock, Provenance } from "../types";

interface MessageBubbleProps {
  message: Message;
  userMessage?: string;
}

function shortFunctionName(name: string): string {
  const parts = name.split("__");
  return parts.length === 3 ? parts[2] : name;
}

function shortGenieName(name: string): string {
  return name.replace(/^agent-/, "");
}

function ProvenanceBadge({ source }: { source: Provenance }) {
  if (source.kind === "uc_function") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200"
        title={source.name}
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
        Trusted · <span className="font-mono">{shortFunctionName(source.name)}</span>
      </span>
    );
  }
  if (source.kind === "genie") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-[#F3EEF9] text-[#472F7A] border border-[#D6C7EA]"
        title={source.name}
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 2a1 1 0 011 1v1.07A6.002 6.002 0 0116 10h1a1 1 0 110 2h-1a6.002 6.002 0 01-5 5.93V19a1 1 0 11-2 0v-1.07A6.002 6.002 0 014 12H3a1 1 0 110-2h1a6.002 6.002 0 015-5.93V3a1 1 0 011-1zm0 4a4 4 0 100 8 4 4 0 000-8z" />
        </svg>
        Genie · <span className="font-mono">{shortGenieName(source.name)}</span>
      </span>
    );
  }
  if (source.kind === "knowledge_assistant") {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200"
        title={source.name}
      >
        <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M9 4.804A7.968 7.968 0 005.5 4c-1.255 0-2.443.29-3.5.804v10A7.969 7.969 0 015.5 14c1.669 0 3.218.51 4.5 1.385A7.962 7.962 0 0114.5 14c1.255 0 2.443.29 3.5.804v-10A7.968 7.968 0 0014.5 4c-1.255 0-2.443.29-3.5.804V12a1 1 0 11-2 0V4.804z" />
        </svg>
        Knowledge · <span className="font-mono">{source.name}</span>
      </span>
    );
  }
  return null;
}

function TrustedBadges({ sources }: { sources: Provenance[] }) {
  const filtered = sources.filter(
    (s) => s.kind === "uc_function" || s.kind === "genie" || s.kind === "knowledge_assistant"
  );
  if (filtered.length === 0) return null;
  const seen = new Set<string>();
  const unique = filtered.filter((s) => {
    const key = `${s.kind}:${s.name}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {unique.map((s, i) => (
        <ProvenanceBadge key={i} source={s} />
      ))}
    </div>
  );
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*|_[^_\n]+_|`[^`\n]+`)/g);
  return parts.map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length >= 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("_") && part.endsWith("_") && part.length >= 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code key={key} className="bg-gray-800 px-1 rounded text-xs font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

const HEADER_CLASSES: Record<number, string> = {
  1: "text-lg font-semibold text-gray-900 mt-2 mb-1",
  2: "text-base font-semibold text-gray-900 mt-2 mb-1",
  3: "text-sm font-semibold text-gray-800 mt-2 mb-1",
};

function renderMarkdown(text: string, keyPrefix: string): React.ReactNode {
  const lines = text.split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  const isHeader = (s: string) => /^#{1,3}\s+/.test(s);
  const isOl = (s: string) => /^\d+\.\s+/.test(s);
  const isUl = (s: string) => /^[-*]\s+/.test(s);

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i++;
      continue;
    }

    const headerMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headerMatch) {
      const level = headerMatch[1].length as 1 | 2 | 3;
      const content = headerMatch[2];
      const Tag = (`h${level}` as "h1" | "h2" | "h3");
      out.push(
        <Tag key={`${keyPrefix}-h-${i}`} className={HEADER_CLASSES[level]}>
          {renderInline(content, `${keyPrefix}-h-${i}`)}
        </Tag>
      );
      i++;
      continue;
    }

    if (isOl(line)) {
      const items: React.ReactNode[] = [];
      const startIdx = i;
      while (i < lines.length && isOl(lines[i])) {
        const item = lines[i].replace(/^\d+\.\s+/, "");
        items.push(
          <li key={`${keyPrefix}-oli-${i}`}>{renderInline(item, `${keyPrefix}-oli-${i}`)}</li>
        );
        i++;
      }
      out.push(
        <ol key={`${keyPrefix}-ol-${startIdx}`} className="list-decimal ml-5 text-sm text-gray-800 leading-relaxed space-y-0.5 mb-1">
          {items}
        </ol>
      );
      continue;
    }

    if (isUl(line)) {
      const items: React.ReactNode[] = [];
      const startIdx = i;
      while (i < lines.length && isUl(lines[i])) {
        const item = lines[i].replace(/^[-*]\s+/, "");
        items.push(
          <li key={`${keyPrefix}-uli-${i}`}>{renderInline(item, `${keyPrefix}-uli-${i}`)}</li>
        );
        i++;
      }
      out.push(
        <ul key={`${keyPrefix}-ul-${startIdx}`} className="list-disc ml-5 text-sm text-gray-800 leading-relaxed space-y-0.5 mb-1">
          {items}
        </ul>
      );
      continue;
    }

    const paraLines: string[] = [];
    const startIdx = i;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !isHeader(lines[i]) &&
      !isOl(lines[i]) &&
      !isUl(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    out.push(
      <p key={`${keyPrefix}-p-${startIdx}`} className="text-sm text-gray-800 leading-relaxed mb-1">
        {paraLines.map((l, li) => (
          <span key={`${keyPrefix}-p-${startIdx}-l-${li}`}>
            {renderInline(l, `${keyPrefix}-p-${startIdx}-l-${li}`)}
            {li < paraLines.length - 1 && <br />}
          </span>
        ))}
      </p>
    );
  }

  return <>{out}</>;
}

export default function MessageBubble({ message, userMessage = "" }: MessageBubbleProps) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end mb-3">
        <div className="bg-[#472F7A] rounded-2xl rounded-br-sm px-4 py-2 max-w-[70%] text-white text-sm leading-relaxed">
          {message.content}
        </div>
      </div>
    );
  }

  const wantsChart = isChartRequest(userMessage);

  const renderSegments = (text: string, keyPrefix: string) =>
    splitOnTables(text).map((seg, i) => {
      const key = `${keyPrefix}-${i}`;
      if (seg.type === "prose") {
        return (
          <div key={key}>
            {renderMarkdown(seg.text, key)}
          </div>
        );
      }
      if (wantsChart) {
        const data = parseMarkdownTable(seg.text);
        return data ? <DataChart key={key} data={data} raw={seg.text} /> : <DataTable key={key} raw={seg.text} />;
      }
      return <DataTable key={key} raw={seg.text} />;
    });

  const blocks: MessageBlock[] | undefined = message.blocks;

  return (
    <div className="flex items-start gap-3 mb-3">
      {/* AI avatar */}
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#472F7A] flex items-center justify-center text-xs font-bold text-white mt-0.5">
        AI
      </div>
      <div className="flex-1 min-w-0 space-y-2">
        {blocks && blocks.length > 0 ? (
          blocks.map((block) => {
            const hasUc = block.sources.some((s) => s.kind === "uc_function");
            const hasGenie = block.sources.some((s) => s.kind === "genie");
            const hasKa = block.sources.some((s) => s.kind === "knowledge_assistant");
            const borderClass = hasUc
              ? "border-l-2 border-green-500 pl-3"
              : hasGenie
              ? "border-l-2 border-[#472F7A] pl-3"
              : hasKa
              ? "border-l-2 border-blue-500 pl-3"
              : "";
            return (
              <div key={block.id} className={borderClass}>
                {block.sources.length > 0 && (
                  <div className="mb-1">
                    <TrustedBadges sources={block.sources} />
                  </div>
                )}
                {renderSegments(block.text, block.id)}
              </div>
            );
          })
        ) : (
          renderSegments(message.content, "flat")
        )}
      </div>
    </div>
  );
}
