import { useCallback, useEffect, useRef, useState } from "react";
import { sendConversationMessage } from "../api/send-conversation-message";
import type { Source } from "@/src/shared/types";

type UseSendMessageOptions = {
  conversationId?: string | null;
  projectId?: string | null;
  onComplete: (
    conversationId: string | null,
    retrievedSources: Source[] | null,
  ) => void | Promise<void>;
};

export function useSendMessage({
  conversationId = null,
  projectId = null,
  onComplete,
}: UseSendMessageOptions) {
  const [message, setMessage] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    setMessage(null);
    setAnswer("");
    setSources([]);
    setError(null);
    setIsStreaming(false);
    return () => abortRef.current?.abort();
  }, [conversationId]);

  const send = useCallback(
    async (text: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setMessage(text);
      setAnswer("");
      setSources([]);
      setError(null);
      setIsStreaming(true);

      let activeConversationId = conversationId;
      let activeSources: Source[] = [];

      try {
        for await (const event of sendConversationMessage(text, {
          conversationId,
          projectId,
          signal: controller.signal,
        })) {
          if (event.type === "conversation") {
            activeConversationId = event.conversation.id;
          } else if (event.type === "sources") {
            activeSources = event.sources;
            setSources(event.sources);
          } else if (event.type === "token") {
            setAnswer((current) => current + event.token);
          } else if (event.type === "done") {
            const retrievedSources =
              event.retrievedSources.length > 0
                ? event.retrievedSources
                : activeSources;
            setSources(retrievedSources);
            await onComplete(activeConversationId, retrievedSources);
            setMessage(null);
            setIsStreaming(false);
            return;
          }
        }

        if (!controller.signal.aborted) {
          setError("The connection closed before the reply finished.");
          setIsStreaming(false);
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        setError(
          cause instanceof Error ? cause.message : "Something went wrong.",
        );
        setIsStreaming(false);
      }
    },
    [conversationId, onComplete, projectId],
  );

  return { message, answer, sources, error, isStreaming, send };
}
