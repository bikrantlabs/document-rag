import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRightIcon,
  BookOpenIcon,
  FileSearchIcon,
  LightbulbIcon,
  RotateCwIcon,
} from "lucide-react";
import PromptBar from "./prompt-bar";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Bubble, BubbleContent } from "@/frontend/components/ui/bubble";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";
import type { RetrievedContext } from "@/src/shared/types";

export function NewConversation() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [suggestedPrompt, setSuggestedPrompt] = useState("");

  const onComplete = useCallback(
    async (
      conversationId: string | null,
      retrievedContext: RetrievedContext[] | null,
    ) => {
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
    <div className="relative flex min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden bg-[var(--page)]">
      {message === null ? (
        <section className="flex flex-1 flex-col justify-center overflow-x-hidden px-5 pb-40 pt-8 sm:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col">
            <h1 className="max-w-2xl font-sans text-4xl font-medium leading-[1.08] tracking-[-0.045em] text-[var(--ink)] sm:text-5xl">
              Ask your documents a question.
            </h1>
            <p className="mt-3 max-w-lg text-[15px] leading-6 text-[var(--ink-2)]">
              Get answers based on the files in your library.
            </p>
            <div className="mt-10 grid w-full grid-cols-1 gap-x-10 text-left sm:grid-cols-2">
              {[
                {
                  icon: BookOpenIcon,
                  title: "Find the key ideas",
                  prompt: "Summarize the key ideas across my documents",
                },
                {
                  icon: FileSearchIcon,
                  title: "Compare concepts",
                  prompt: "Compare the main concepts covered in my documents",
                },
                {
                  icon: LightbulbIcon,
                  title: "Make it clearer",
                  prompt: "Explain a difficult concept in simple terms",
                },
                {
                  icon: ArrowUpRightIcon,
                  title: "Explore a topic",
                  prompt:
                    "What should I know about the most important topics here?",
                },
              ].map(({ icon: Icon, title, prompt }) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => setSuggestedPrompt(prompt)}
                  className="group flex min-h-14 items-center gap-3 border-b border-[var(--line)] py-3 text-left transition-colors hover:text-[var(--accent-ink)]"
                >
                  <Icon
                    className="size-4 shrink-0 text-[var(--ink-3)] group-hover:text-[var(--accent-ink)]"
                    strokeWidth={1.8}
                  />
                  <span className="flex-1 text-sm text-[var(--ink)]">
                    {title}
                  </span>
                  <ArrowUpRightIcon className="size-4 text-[var(--ink-3)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pt-10 pb-44">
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

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-[var(--page)] px-4 pt-3 pb-4">
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          <PromptBar
            demo={false}
            onSend={(text) => void send(text)}
            disabled={isStreaming}
            suggestedPrompt={suggestedPrompt}
          />
        </div>
      </div>
    </div>
  );
}
