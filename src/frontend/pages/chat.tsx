import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileTextIcon, RotateCwIcon } from "lucide-react";
import { useConversationDocuments } from "@/frontend/hooks/use-documents";
import { useMessages } from "@/frontend/hooks/use-messages";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { DocumentSection } from "@/frontend/components/documents/document-section";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";
import {
  AssistantMark,
  StarterList,
  ThinkingLine,
  UserBubble,
} from "@/frontend/components/conversation/message-parts";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
} from "@/frontend/components/ui/message-scroller";
import PromptBar from "@/frontend/components/conversation/prompt-bar";
import { SourcesList } from "@/frontend/components/conversation/source-citation";

export function ChatPage() {
  const { conversationId = "" } = useParams<{ conversationId: string }>();
  const queryClient = useQueryClient();
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const [showDocuments, setShowDocuments] = useState(false);
  const documentsQuery = useConversationDocuments(conversationId);
  const onComplete = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["conversations"] });
  }, [queryClient]);
  const {
    message: pendingMessage,
    answer,
    sources,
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
    <div className="relative flex min-h-0 w-full max-w-full flex-1 flex-col overflow-x-hidden bg-[var(--page)]">
      <div className="relative z-0 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-end border-b border-[var(--line)] bg-[var(--surface)] px-5 py-2">
          <div className="mx-auto flex w-full max-w-3xl justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-expanded={showDocuments}
              onClick={() => setShowDocuments((current) => !current)}
              className="h-7 gap-1.5 px-2.5 text-[12px] text-[var(--ink-2)]"
            >
              <FileTextIcon className="size-3.5" strokeWidth={1.5} />
              Documents
              {documentsQuery.data && (
                <span className="text-[var(--ink-3)]">
                  ({documentsQuery.data.items.length})
                </span>
              )}
            </Button>
          </div>
        </div>

        {showDocuments && (
          <div className="max-h-[40vh] overflow-y-auto border-b border-[var(--line)] bg-[var(--page)] px-5 py-4">
            <div className="mx-auto w-full max-w-3xl">
              <DocumentSection
                scope={{ conversationId }}
                documents={documentsQuery.data?.items ?? []}
                isLoading={documentsQuery.isPending}
                isError={documentsQuery.isError}
                onRetry={() => documentsQuery.refetch()}
                description="PDF and TXT files attached only to this conversation."
              />
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1">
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
              <MessageScrollerContent className="relative mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pt-8 pb-52">
                {isPending && (
                  <div className="flex flex-col gap-8 pt-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={index}
                        className={
                          index % 2 === 1
                            ? "relative ml-auto h-11 w-1/2 overflow-hidden rounded-[14px] rounded-br-[5px] bg-[var(--hover)]"
                            : "relative h-24 w-3/4 overflow-hidden rounded-[10px] bg-[var(--hover)]"
                        }
                      >
                        <div className="shimmer absolute inset-0" />
                      </div>
                    ))}
                  </div>
                )}

                {isError && (
                  <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 text-[13.5px]">
                    <p className="text-[var(--ink-2)]">
                      Couldn&apos;t load messages
                    </p>
                    <Button variant="outline" size="sm" onClick={() => refetch()}>
                      <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
                      Retry
                    </Button>
                  </div>
                )}

                {!isPending && !isError && data?.items.length === 0 && (
                  <div className="flex flex-col gap-5 py-16">
                    <div>
                      <h2 className="font-display text-[36px] leading-[1.08] font-semibold tracking-[-0.03em] text-[var(--ink)]">
                        Start with a question
                      </h2>
                      <p className="mt-2 max-w-sm text-[14px] leading-6 text-[var(--ink-2)]">
                        Ask a follow-up or open a new thread from your
                        documents.
                      </p>
                    </div>
                    <div className="max-w-xl">
                      <StarterList onPick={(prompt) => void send(prompt)} />
                    </div>
                  </div>
                )}

                {data?.items.map((message, index) => {
                  const isUser = message.role === "user";
                  return (
                    <MessageScrollerItem
                      key={message.id}
                      messageId={message.id}
                      scrollAnchor={isUser}
                    >
                      <Message
                        align={isUser ? "end" : "start"}
                        className="rise-in"
                        style={
                          {
                            "--rise-delay": `${Math.min(index, 6) * 36}ms`,
                          } as CSSProperties
                        }
                      >
                        {!isUser && <AssistantMark />}
                        <MessageContent
                          className={isUser ? "items-end" : "items-start"}
                        >
                          {isUser ? (
                            <UserBubble>
                              <p className="whitespace-pre-wrap">
                                {message.content}
                              </p>
                            </UserBubble>
                          ) : (
                            <>
                              <div className="answer-prose w-full min-w-0">
                                <Markdown sources={message.sources}>
                                  {message.content}
                                </Markdown>
                              </div>
                              <SourcesList
                                sources={message.sources}
                                content={message.content}
                              />
                            </>
                          )}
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
                    <Message align="end" className="rise-in">
                      <MessageContent className="items-end">
                        <UserBubble>
                          <p className="whitespace-pre-wrap">
                            {pendingMessage}
                          </p>
                        </UserBubble>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                )}

                {pendingMessage !== null && (isStreaming || answer) && (
                  <MessageScrollerItem
                    key="pending-assistant-message"
                    messageId="pending-assistant-message"
                  >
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
                  </MessageScrollerItem>
                )}

                {error && (
                  <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[color-mix(in_srgb,var(--red)_22%,var(--line))] bg-[var(--red-tint)] px-5 py-4 text-[13.5px]">
                    <p className="text-[var(--ink)]">{error}</p>
                    <Button variant="outline" size="sm" onClick={retry}>
                      <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
                      Retry
                    </Button>
                  </div>
                )}

                {data?.hasMore && (
                  <Button
                    variant="ghost"
                    className="mx-auto text-[var(--ink-3)]"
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
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[var(--page)] via-[var(--page)] to-transparent px-4 pt-12 pb-4">
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          <PromptBar
            demo={false}
            onSend={(text) => void send(text)}
            disabled={isStreaming}
          />
          <p className="mt-2 hidden text-center text-[11px] text-[var(--ink-3)] sm:block">
            Enter to send · Shift + Enter for a new line
          </p>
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
