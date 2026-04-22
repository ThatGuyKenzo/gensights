import { useState, useCallback, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import ChatThread from "./components/ChatThread";
import ChatInput from "./components/ChatInput";
import { useConversations } from "./hooks/useConversations";
import { useStreamingChat } from "./hooks/useStreamingChat";

export default function App() {
  const [inputValue, setInputValue] = useState("");

  const {
    conversations,
    activeId,
    messages,
    fetchConversations,
    createConversation,
    loadConversation,
    deleteConversation,
    addUserMessage,
    addErrorMessage,
    handleStreamEvent,
    resetStreamState,
  } = useConversations();

  const handleDone = useCallback(() => {}, []);
  const handleError = useCallback(
    (error: string) => addErrorMessage(error),
    [addErrorMessage]
  );

  const { isStreaming, sendMessage, abort: abortStream } = useStreamingChat({
    onEvent: handleStreamEvent,
    onDone: handleDone,
    onError: handleError,
  });

  // Core submit handler — accepts optional text override (used by pill submits)
  const handleSubmit = useCallback(
    async (textOverride?: string) => {
      const text = (textOverride ?? inputValue).trim();
      if (!text || isStreaming) return;

      let convId = activeId;
      if (!convId) {
        const conv = await createConversation();
        if (!conv) return;
        convId = conv.id;
      }

      setInputValue("");
      addUserMessage(text);
      resetStreamState();

      // Build messages array including the new user message
      const payload = [
        ...messages,
        {
          id: "pending",
          role: "user" as const,
          content: text,
          timestamp: new Date().toISOString(),
        },
      ];
      await sendMessage(convId, payload.map(({ role, content }) => ({ role, content })));
    },
    [inputValue, isStreaming, activeId, createConversation, messages, addUserMessage, resetStreamState, sendMessage]
  );

  const handleLoadConversation = useCallback(
    async (id: string) => {
      abortStream();
      await loadConversation(id);
    },
    [abortStream, loadConversation]
  );

  const handlePillSubmit = useCallback(
    (text: string) => {
      handleSubmit(text);
    },
    [handleSubmit]
  );

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  const hasMessages = messages.length > 0;

  return (
    <div className="flex h-screen bg-white text-gray-900">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onNew={createConversation}
        onSelect={handleLoadConversation}
        onDelete={deleteConversation}
      />
      <div className="flex flex-col flex-1 min-w-0">
        <ChatThread
          messages={messages}
          isStreaming={isStreaming}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSubmit={() => handleSubmit()}
          onPillSubmit={handlePillSubmit}
        />
        {hasMessages && (
          <div className="px-4 py-3 border-t border-gray-200">
            <ChatInput
              value={inputValue}
              onChange={setInputValue}
              onSubmit={() => handleSubmit()}
              isStreaming={isStreaming}
            />
          </div>
        )}
      </div>
    </div>
  );
}
