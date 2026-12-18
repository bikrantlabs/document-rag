import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  FolderIcon,
  MessageSquareIcon,
  PlusIcon,
  RotateCwIcon,
} from "lucide-react";
import { Button, buttonVariants } from "@/frontend/components/ui/button";
import { useProject } from "@/frontend/hooks/use-projects";
import { useProjectDocuments } from "@/frontend/hooks/use-documents";
import { DocumentSection } from "@/frontend/components/documents/document-section";
import { useConversations } from "@/frontend/hooks/use-conversations";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import { cn } from "cn";

export function ProjectPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
  const projectQuery = useProject(projectId);
  const documentsQuery = useProjectDocuments(projectId);
  const conversationsQuery = useConversations({
    projectId: projectId ?? null,
    limit,
    offset: 0,
  });

  if (projectQuery.isPending) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[var(--page)]">
        <div className="mx-auto w-full max-w-3xl px-5 pt-10 pb-20 sm:px-8">
          <div className="shimmer mb-3 h-4 w-24 rounded-[5px] bg-[var(--hover-2)]" />
          <div className="shimmer h-9 w-64 rounded-[8px] bg-[var(--hover-2)]" />
          <div className="mt-10 h-40 rounded-[14px] border border-[var(--line)] bg-[var(--surface)]" />
        </div>
      </div>
    );
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <div className="flex min-h-0 flex-1 flex-col bg-[var(--page)] px-5 pt-10 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] px-5 py-4 text-[13.5px]">
          <p className="text-[var(--ink-2)]">Couldn&apos;t load project</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => projectQuery.refetch()}
          >
            <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const project = projectQuery.data;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[var(--page)]">
      <div className="mx-auto w-full max-w-3xl px-5 pt-10 pb-20 sm:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 text-[12px] font-medium text-[var(--ink-3)]">
              <FolderIcon className="size-3.5" strokeWidth={1.75} />
              Project
            </div>
            <h1 className="truncate font-display text-[32px] leading-[1.1] font-normal tracking-[-0.015em] text-[var(--ink)] sm:text-[38px]">
              {project.name}
            </h1>
            <p className="mt-2 text-[14px] leading-6 text-[var(--ink-2)]">
              Conversations and documents shared inside this project.
            </p>
          </div>
          <Link
            to={`/projects/${project.id}/new`}
            className={cn(buttonVariants(), "h-9 shrink-0 gap-2 px-3.5")}
          >
            <PlusIcon className="size-4" strokeWidth={1.75} />
            New chat
          </Link>
        </div>

        <div className="mt-10">
          <DocumentSection
            scope={{ projectId: project.id }}
            documents={documentsQuery.data?.items ?? []}
            isLoading={documentsQuery.isPending}
            isError={documentsQuery.isError}
            onRetry={() => documentsQuery.refetch()}
            description="PDF and TXT files shared by every conversation in this project."
          />
        </div>

        <section className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[13px] font-medium text-[var(--ink-2)]">
              Conversations
            </h2>
            {conversationsQuery.data && (
              <span className="text-[12px] text-[var(--ink-3)]">
                {conversationsQuery.data.total}
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface)]">
            {conversationsQuery.isPending && (
              <div className="flex flex-col gap-3 p-4">
                {Array.from({ length: 3 }).map((_, index) => (
                  <div
                    key={index}
                    className="shimmer h-9 rounded-[7px] bg-[var(--hover)]"
                  />
                ))}
              </div>
            )}

            {conversationsQuery.isError && (
              <div className="flex flex-col items-start gap-3 p-4">
                <p className="text-[13px] text-[var(--ink-2)]">
                  Couldn&apos;t load project conversations
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => conversationsQuery.refetch()}
                >
                  <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
                  Retry
                </Button>
              </div>
            )}

            {!conversationsQuery.isPending &&
              !conversationsQuery.isError &&
              conversationsQuery.data?.items.length === 0 && (
                <div className="px-5 py-8 text-center">
                  <p className="text-[13.5px] text-[var(--ink-2)]">
                    No conversations in this project yet.
                  </p>
                  <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
                    Start a new chat to use this project&apos;s documents.
                  </p>
                </div>
              )}

            {conversationsQuery.data?.items.map((conversation) => (
              <Link
                key={conversation.id}
                to={`/c/${conversation.id}`}
                className="flex items-center gap-3 border-b border-[var(--line-soft)] px-4 py-3 text-[13.5px] text-[var(--ink-2)] transition-colors last:border-b-0 hover:bg-[var(--hover)] hover:text-[var(--ink)]"
              >
                <MessageSquareIcon
                  className="size-4 shrink-0 text-[var(--ink-3)]"
                  strokeWidth={1.5}
                />
                <span className="min-w-0 flex-1 truncate">
                  {conversation.title ?? "New chat"}
                </span>
              </Link>
            ))}
          </div>

          {conversationsQuery.data?.hasMore && (
            <div className="mt-3 flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                disabled={conversationsQuery.isFetching}
                onClick={() =>
                  setLimit((current) => current + DEFAULT_PAGE_SIZE)
                }
              >
                Load more conversations
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
