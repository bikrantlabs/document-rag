import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, useNavigate, useParams } from "react-router";
import { NewChatUploader } from "@/frontend/components/documents/new-chat-uploader";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRightIcon, FolderIcon, RotateCwIcon } from "lucide-react";
import PromptBar from "./prompt-bar";
import { useProject } from "@/frontend/hooks/use-projects";
import { useSendMessage } from "@/frontend/hooks/use-send-message";
import { Message, MessageContent } from "@/frontend/components/ui/message";
import { Markdown } from "@/frontend/components/ui/markdown";
import { Button } from "@/frontend/components/ui/button";
import { SourcesList } from "@/frontend/components/conversation/source-citation";
import {
  AssistantMark,
  BrandLockup,
  StarterList,
  ThinkingLine,
  UserBubble,
} from "@/frontend/components/conversation/message-parts";

export function NewConversation() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const projectQuery = useProject(projectId);
  const projectName = projectQuery.data?.name ?? null;
  const [draftConversationId, setDraftConversationId] = useState<
    string | null
  >(null);
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [suggestedPrompt, setSuggestedPrompt] = useState("");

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
    useSendMessage({
      conversationId: draftConversationId,
      projectId: projectId ?? null,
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
        <section className="flex flex-1 flex-col justify-center overflow-x-hidden px-5 pt-8 pb-44 sm:px-8">
          <div className="mx-auto flex w-full max-w-3xl flex-col">
            <div className="rise-in mb-8 flex flex-wrap items-center gap-3">
              <BrandLockup size="lg" />
              {projectId && (
                <>
                  <span
                    aria-hidden
                    className="h-4 w-px bg-[var(--line-strong)]"
                  />
                  <Link
                    to={`/projects/${projectId}`}
                    title="Back to project"
                    className="group inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] py-1 pr-2 pl-2.5 text-[12.5px] font-medium text-[var(--ink-2)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--ink)]"
                  >
                    <FolderIcon
                      className="size-3.5 shrink-0 text-[var(--ink-3)]"
                      strokeWidth={1.5}
                    />
                    <span className="max-w-[220px] truncate">
                      {projectName ?? "Project"}
                    </span>
                    <ArrowUpRightIcon
                      className="size-3 shrink-0 text-[var(--ink-3)] transition-[color,transform] group-hover:text-[var(--ink)]"
                      strokeWidth={1.75}
                    />
                  </Link>
                </>
              )}
            </div>
            <h1
              className="rise-in max-w-2xl font-display text-[44px] leading-[1.03] font-semibold tracking-[-0.035em] text-[var(--ink)] sm:text-[58px]"
              style={{ "--rise-delay": "0ms" } as CSSProperties}
            >
              {projectId
                ? "Ask this project a question"
                : "Ask your library a question"}
            </h1>
            <p
              className="rise-in mt-4 max-w-md text-[15px] leading-6 text-[var(--ink-2)]"
              style={{ "--rise-delay": "60ms" } as CSSProperties}
            >
              {projectId
                ? "Answers draw from the files shared in this project and cite the page they came from."
                : "Answers draw from the files in your library and cite the page they came from."}
            </p>
            <div
              className="rise-in mt-10 max-w-xl"
              style={{ "--rise-delay": "120ms" } as CSSProperties}
            >
              <StarterList onPick={setSuggestedPrompt} />
            </div>
          </div>
        </section>
      ) : (
        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 pt-10 pb-52">
            {projectId && (
              <Link
                to={`/projects/${projectId}`}
                className="flex w-fit items-center gap-1.5 text-[12.5px] text-[var(--ink-3)] transition-colors hover:text-[var(--ink)]"
              >
                <FolderIcon className="size-3.5" strokeWidth={1.5} />
                {projectName ?? "Project"}
              </Link>
            )}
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
              <div className="flex flex-col items-start gap-3 rounded-[12px] border border-[color-mix(in_srgb,var(--red)_22%,var(--line))] bg-[var(--red-tint)] px-5 py-4 text-[13.5px]">
                <p className="text-[var(--ink)]">{error}</p>
                <Button variant="outline" size="sm" onClick={retry}>
                  <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
                  Retry
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[var(--page)] via-[var(--page)] to-transparent px-4 pt-12 pb-4">
        <div className="pointer-events-auto mx-auto w-full max-w-3xl">
          {message === null && (
            <NewChatUploader
              projectId={projectId ?? null}
              projectName={projectName}
              conversationId={draftConversationId}
              onConversationCreated={setDraftConversationId}
              onUploadingChange={setIsUploading}
            />
          )}
          <PromptBar
            demo={false}
            onSend={(text) => {
              if (!isUploading) void send(text);
            }}
            disabled={isStreaming || isUploading}
            suggestedPrompt={suggestedPrompt}
          />
          {message === null && (
            <p className="mt-2 hidden text-center text-[11px] text-[var(--ink-3)] sm:block">
              Enter to send · Shift + Enter for a new line
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
