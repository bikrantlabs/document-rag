import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { RotateCwIcon } from "lucide-react";
import PromptBar from "./prompt-bar";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";
import { SourcesList } from "@/frontend/components/conversation/source-citation";
import {
  AssistantMark,
  ThinkingLine,
  UserBubble,
} from "@/frontend/components/conversation/message-parts";

type ProjectPromptProps = {
  projectId: string;
  projectName: string;
};

export function ProjectPrompt({ projectId, projectName }: ProjectPromptProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const onComplete = useCallback(
    async (conversationId: string | null) => {
      if (!conversationId) {
        throw new Error("The server did not return a conversation.");
      }
      await queryClient.invalidateQueries({ queryKey: ["conversations"] });
      navigate(`/c/${conversationId}`);
    },
    [navigate, queryClient],
  );

  const { message, answer, sources, error, isStreaming, send } =
    useSendMessage({ projectId, onComplete });

  const retry = () => {
    if (message) void send(message);
  };

  return (
    <section aria-label="Start a conversation in this project">
      {(message === null || error !== null) && (
        <PromptBar
          demo={false}
          placeholder={`Ask ${projectName} a question…`}
          onSend={(text) => void send(text)}
          disabled={isStreaming}
        />
      )}

      {message !== null && (
        <div className="mt-6 flex flex-col gap-6 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] px-5 py-5">
          <Message align="end" className="rise-in">
            <MessageContent className="items-end">
              <UserBubble>
                <p className="whitespace-pre-wrap">{message}</p>
              </UserBubble>
            </MessageContent>
          </Message>

          {(isStreaming || answer) && (
            <Message align="start" className="rise-in">
              <AssistantMark />
              <MessageContent className="items-start">
                {answer ? (
                  <div className="answer-prose w-full min-w-0">
                    <Markdown sources={sources}>{answer}</Markdown>
                  </div>
                ) : (
                  <ThinkingLine />
                )}
                <SourcesList sources={sources} content={answer} />
              </MessageContent>
            </Message>
          )}

          {error && (
            <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[color-mix(in_srgb,var(--red)_22%,var(--line))] bg-[var(--red-tint)] px-4 py-3 text-[13.5px]">
              <p className="text-[var(--ink)]">{error}</p>
              <Button variant="outline" size="sm" onClick={retry}>
                <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
                Retry
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
