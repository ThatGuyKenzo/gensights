import ChatInput from "./ChatInput";

const SUGGESTIONS = [
  "Oreo P&L for Q1 2025",
  "Cadbury marketing ROI 2024",
  "Which brands are at stockout risk?",
  "Plot Digital vs TV ROI for Ritz",
  "Fill rate by region",
  "Toblerone YTD 2025 revenue",
];

interface EmptyStateProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onPillSubmit: (text: string) => void;
  isStreaming: boolean;
}

export default function EmptyState({
  value,
  onChange,
  onSubmit,
  onPillSubmit,
  isStreaming,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4 px-6">
      <div className="w-full max-w-xl">
        <ChatInput
          value={value}
          onChange={onChange}
          onSubmit={onSubmit}
          isStreaming={isStreaming}
        />
      </div>
      <div className="flex flex-wrap gap-2 justify-center max-w-xl">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onPillSubmit(s)}
            className="bg-white border border-gray-300 hover:border-[#472F7A] hover:text-[#472F7A] rounded-full px-3 py-1.5 text-gray-600 text-xs transition-colors cursor-pointer whitespace-nowrap shadow-sm"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
