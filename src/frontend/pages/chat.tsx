import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquareIcon, RotateCwIcon } from "lucide-react";
import { useMessages } from "@/frontend/hooks/use-messages";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Bubble, BubbleContent } from "@/frontend/components/ui/bubble";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";
import { Skeleton } from "@/frontend/components/ui/skeleton";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
} from "@/frontend/components/ui/message-scroller";
import { PromptInput } from "@/frontend/components/conversation/prompt-input";

export function ChatPage() {
  const { conversationId = "" } = useParams<{ conversationId: string }>();
  const queryClient = useQueryClient();
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const onComplete = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }, [queryClient]);
  const {
    message: pendingMessage,
    answer,
    error,
    isStreaming,
    send,
  } = useSendMessage({ conversationId, onComplete });
  const { data, isPending, isError, isFetching, refetch } = useMessages(
    conversationId,
    { limit, offset: 0 },
  );

  const retry = () => {
    if (pendingMessage) void send(pendingMessage);
  };

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <MessageScrollerProvider
        key={conversationId}
        autoScroll
        defaultScrollPosition="end"
      >
        <ScrollToEndOnCompletion
          isStreaming={isStreaming}
          pendingMessage={pendingMessage}
        />
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent className="mx-auto w-full max-w-3xl px-4 pt-6 pb-44">
              {isPending && (
                <div className="flex flex-col gap-4">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className={
                        index % 2 === 1 ? "ml-auto h-14 w-1/2" : "h-24 w-3/4"
                      }
                    />
                  ))}
                </div>
              )}

              {isError && (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-sm">
                  <p className="text-muted-foreground">
                    Couldn&apos;t load messages.
                  </p>
                  <Button variant="outline" onClick={() => refetch()}>
                    <RotateCwIcon />
                    Retry
                  </Button>
                </div>
              )}

              {!isPending && !isError && data?.items.length === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
                  <MessageSquareIcon className="size-6" />
                  <p>No messages yet</p>
                </div>
              )}

              {data?.items.map((message) => {
                const isUser = message.role === "user";
                return (
                  <MessageScrollerItem
                    key={message.id}
                    messageId={message.id}
                    scrollAnchor={isUser}
                  >
                    <Message align={isUser ? "end" : "start"}>
                      <MessageContent>
                        <Bubble
                          align={isUser ? "end" : "start"}
                          variant={isUser ? "muted" : "ghost"}
                        >
                          <BubbleContent>
                            {isUser ? (
                              <p className="whitespace-pre-wrap">
                                {message.content}
                              </p>
                            ) : (
                              <Markdown>{message.content}</Markdown>
                            )}
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                );
              })}

              {pendingMessage !== null && (
                <MessageScrollerItem
                  key="pending-user-message"
                  messageId="pending-user-message"
                  scrollAnchor
                >
                  <Message align="end">
                    <MessageContent>
                      <Bubble align="end" variant="muted">
                        <BubbleContent>
                          <p className="whitespace-pre-wrap">
                            {pendingMessage}
                          </p>
                        </BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )}

              {pendingMessage !== null && (isStreaming || answer) && (
                <MessageScrollerItem
                  key="pending-assistant-message"
                  messageId="pending-assistant-message"
                >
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
                </MessageScrollerItem>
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

              {data?.hasMore && (
                <Button
                  variant="ghost"
                  className="mx-auto"
                  disabled={isFetching}
                  onClick={() =>
                    setLimit((current) => current + DEFAULT_PAGE_SIZE)
                  }
                >
                  Load more messages
                </Button>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton className="data-[direction=end]:bottom-36" />
        </MessageScroller>
      </MessageScrollerProvider>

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

function ScrollToEndOnCompletion({
  isStreaming,
  pendingMessage,
}: {
  isStreaming: boolean;
  pendingMessage: string | null;
}) {
  const { scrollToEnd } = useMessageScroller();
  const wasStreaming = useRef(isStreaming);

  useLayoutEffect(() => {
    if (wasStreaming.current && !isStreaming && pendingMessage === null) {
      scrollToEnd({ behavior: "auto" });
    }
    wasStreaming.current = isStreaming;
  }, [isStreaming, pendingMessage, scrollToEnd]);

  return null;
}
