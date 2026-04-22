import { useRef, useEffect } from "react";

interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isStreaming: boolean;
  placeholder?: string;
}

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  isStreaming,
  placeholder = "Ask about brands, P&L, supply chain, or marketing ROI...",
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const lineHeight = 24;
    const maxLines = 4;
    el.style.height = Math.min(el.scrollHeight, lineHeight * maxLines) + "px";
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) onSubmit();
    }
  };

  return (
    <div className="flex items-end gap-2 bg-white border border-gray-300 rounded-xl p-3 shadow-sm">
      <textarea
        ref={textareaRef}
        className="flex-1 bg-transparent text-gray-900 text-sm placeholder-gray-400 resize-none outline-none leading-6"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
      />
      <button
        onClick={onSubmit}
        disabled={isStreaming || !value.trim()}
        className="flex-shrink-0 bg-[#472F7A] hover:bg-[#5A3E96] disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold px-3 py-1.5 rounded-lg transition-colors"
      >
        {isStreaming ? "..." : "Send ↑"}
      </button>
    </div>
  );
}
