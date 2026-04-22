import { useState, useCallback, useRef } from "react";
import type { Conversation, Message, MessageBlock, Provenance, StreamEvent } from "../types";

const API = "/api";

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const fetchConversations = useCallback(async () => {
    const res = await fetch(`${API}/conversations`);
    if (!res.ok) { console.error(`fetchConversations failed: ${res.status}`); return; }
    const data: Conversation[] = await res.json();
    setConversations(data);
  }, []);

  const createConversation = useCallback(async () => {
    const res = await fetch(`${API}/conversations`, { method: "POST" });
    if (!res.ok) { console.error(`createConversation failed: ${res.status}`); return; }
    const conv: Conversation = await res.json();
    setConversations((prev) => [conv, ...prev]);
    setActiveId(conv.id);
    setMessages([]);
    return conv;
  }, []);

  const loadConversation = useCallback(async (id: string) => {
    // Cancel any in-flight load
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setActiveId(id);
    try {
      const res = await fetch(`${API}/conversations/${id}/messages`, {
        signal: controller.signal,
      });
      if (!res.ok) { console.error(`loadConversation failed: ${res.status}`); return; }
      const msgs: Message[] = await res.json();
      setMessages(msgs);
    } catch (err) {
      if ((err as Error).name !== "AbortError") throw err;
    }
  }, []);

  const deleteConversation = useCallback(
    async (id: string) => {
      const res = await fetch(`${API}/conversations/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) { console.error(`deleteConversation failed: ${res.status}`); return; }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
        setMessages([]);
      }
    },
    [activeId]
  );

  const addUserMessage = useCallback((content: string) => {
    const msg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, msg]);
    return msg;
  }, []);

  const addErrorMessage = useCallback((content: string) => {
    const msg: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: `⚠️ ${content}`,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, msg]);
  }, []);

  const pendingSourcesRef = useRef<Provenance[]>([]);

  const resetStreamState = useCallback(() => {
    pendingSourcesRef.current = [];
  }, []);

  const handleStreamEvent = useCallback((ev: StreamEvent) => {
    if (ev.t === "tool") {
      if (ev.kind === "uc_function" || ev.kind === "genie") {
        pendingSourcesRef.current.push({ kind: ev.kind, name: ev.name });
      }
      return;
    }

    setMessages((prev) => {
      const last = prev[prev.length - 1];
      const isAssistant = last && last.role === "assistant";

      if (ev.t === "block") {
        const sources = pendingSourcesRef.current;
        pendingSourcesRef.current = [];
        const newBlock: MessageBlock = { id: ev.id, text: "", sources };
        if (isAssistant) {
          const updated: Message = { ...last, blocks: [...(last.blocks ?? []), newBlock] };
          return [...prev.slice(0, -1), updated];
        }
        const newMsg: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "",
          timestamp: new Date().toISOString(),
          blocks: [newBlock],
        };
        return [...prev, newMsg];
      }

      if (ev.t === "delta") {
        if (!isAssistant) {
          const block: MessageBlock = { id: crypto.randomUUID(), text: ev.text, sources: [] };
          const newMsg: Message = {
            id: crypto.randomUUID(),
            role: "assistant",
            content: ev.text,
            timestamp: new Date().toISOString(),
            blocks: [block],
          };
          return [...prev, newMsg];
        }
        const blocks = last.blocks ?? [];
        let newBlocks: MessageBlock[];
        if (blocks.length === 0) {
          newBlocks = [{ id: crypto.randomUUID(), text: ev.text, sources: [] }];
        } else {
          const lastBlock = blocks[blocks.length - 1];
          newBlocks = [
            ...blocks.slice(0, -1),
            { ...lastBlock, text: lastBlock.text + ev.text },
          ];
        }
        const updated: Message = {
          ...last,
          content: last.content + ev.text,
          blocks: newBlocks,
        };
        return [...prev.slice(0, -1), updated];
      }

      return prev;
    });
  }, []);

  const updateConversationTitle = useCallback(
    (id: string, title: string) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === id ? { ...c, title } : c))
      );
    },
    []
  );

  return {
    conversations,
    activeId,
    messages,
    setMessages,
    fetchConversations,
    createConversation,
    loadConversation,
    deleteConversation,
    addUserMessage,
    addErrorMessage,
    handleStreamEvent,
    resetStreamState,
    updateConversationTitle,
  };
}
