import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import EmptyState from "./EmptyState";
import type { Message } from "../types";

interface ChatThreadProps {
  messages: Message[];
  isStreaming: boolean;
  inputValue: string;
  onInputChange: (value: string) => void;
  onSubmit: () => void;
  onPillSubmit: (text: string) => void;
}

export default function ChatThread({
  messages,
  isStreaming,
  inputValue,
  onInputChange,
  onSubmit,
  onPillSubmit,
}: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <EmptyState
        value={inputValue}
        onChange={onInputChange}
        onSubmit={onSubmit}
        onPillSubmit={onPillSubmit}
        isStreaming={isStreaming}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
      {messages.map((msg, i) => {
        const precedingUserMsg =
          msg.role === "assistant"
            ? [...messages].slice(0, i).reverse().find((m) => m.role === "user")?.content ?? ""
            : undefined;
        return (
          <MessageBubble
            key={msg.id}
            message={msg}
            userMessage={precedingUserMsg}
          />
        );
      })}
      {isStreaming && (
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#472F7A] flex items-center justify-center text-xs font-bold text-white">
            AI
          </div>
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
