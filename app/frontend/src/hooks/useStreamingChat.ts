import { useState, useCallback, useRef } from "react";
import type { StreamEvent } from "../types";

interface ChatMessage {
  role: string;
  content: string;
}

interface StreamingChatOptions {
  onEvent: (ev: StreamEvent) => void;
  onDone: () => void;
  onError: (error: string) => void;
}

export function useStreamingChat({ onEvent, onDone, onError }: StreamingChatOptions) {
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const abort = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const sendMessage = useCallback(
    async (conversationId: string, messages: ChatMessage[]) => {
      // Cancel any in-flight stream first
      abort();

      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversation_id: conversationId, messages }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errorText = await res.text();
          let detail = `Agent endpoint error: ${res.status}`;
          try {
            const parsed = JSON.parse(errorText);
            if (parsed.detail) detail = parsed.detail;
          } catch {
            // ignore parse failure
          }
          onError(detail);
          return;
        }

        if (!res.body) {
          onError("No response body from server");
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const flushLine = (line: string) => {
          const trimmed = line.trim();
          if (!trimmed) return;
          try {
            onEvent(JSON.parse(trimmed) as StreamEvent);
          } catch {
            // ignore malformed line
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let nl = buffer.indexOf("\n");
          while (nl !== -1) {
            flushLine(buffer.slice(0, nl));
            buffer = buffer.slice(nl + 1);
            nl = buffer.indexOf("\n");
          }
        }
        if (buffer) flushLine(buffer);

        onDone();
      } catch (err) {
        if ((err as Error).name === "AbortError") return; // cancelled intentionally
        onError(`Network error: ${(err as Error).message}`);
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [onEvent, onDone, onError, abort]
  );

  return { isStreaming, sendMessage, abort };
}
