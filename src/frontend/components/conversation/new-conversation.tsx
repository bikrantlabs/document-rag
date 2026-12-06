import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquareIcon, RotateCwIcon } from "lucide-react";
import { PromptInput } from "./prompt-input";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Bubble, BubbleContent } from "@/frontend/components/ui/bubble";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";

export function NewConversation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);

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

  const { message, answer, error, isStreaming, send } = useSendMessage({
    onComplete,
  });

  // Follow the reply as it streams in.
  useEffect(() => {
    const node = scrollRef.current;
    node?.scrollTo({ top: node.scrollHeight });
  }, [answer, error]);

  const retry = () => {
    if (message) void send(message);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {message === null ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 pb-44 text-center">
          <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <MessageSquareIcon className="size-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-medium">Start a conversation</h1>
            <p className="text-sm text-muted-foreground">
              Ask a question about your documents.
            </p>
          </div>
        </div>
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-6 pb-44">
            <Message align="end">
              <MessageContent>
                <Bubble align="end" variant="muted">
                  <BubbleContent>
                    <p className="whitespace-pre-wrap">{message}</p>
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>

            {(isStreaming || answer) && (
              <Message align="start">
                <MessageContent>
                  <Bubble align="start" variant="ghost">
                    <BubbleContent>
                      {answer ? (
                        <Markdown>{answer}</Markdown>
                      ) : (
                        <p className="animate-pulse text-muted-foreground">
                          Thinking…
                        </p>
                      )}
                    </BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
            )}

            {error && (
              <div className="flex flex-col items-center gap-3 text-sm">
                <p className="text-muted-foreground">{error}</p>
                <Button variant="outline" onClick={retry}>
                  <RotateCwIcon />
                  Retry
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-background via-background/95 to-transparent px-4 pt-10 pb-4">
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          <PromptInput
            onSend={(text) => void send(text)}
            disabled={isStreaming}
          />
        </div>
      </div>
    </div>
  );
}
