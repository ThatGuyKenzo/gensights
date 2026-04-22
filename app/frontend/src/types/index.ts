export type ProvenanceKind = "uc_function" | "genie" | "knowledge_assistant" | "other";

export interface Provenance {
  kind: ProvenanceKind;
  name: string;
}

export interface MessageBlock {
  id: string;
  text: string;
  sources: Provenance[];
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  blocks?: MessageBlock[];
}

export type StreamEvent =
  | { t: "block"; id: string }
  | { t: "delta"; text: string }
  | { t: "tool"; name: string; kind: ProvenanceKind };

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  message_count: number;
}

export interface TableData {
  headers: string[];
  rows: string[][];
}
