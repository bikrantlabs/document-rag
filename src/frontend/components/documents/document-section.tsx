import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileTextIcon,
  LoaderCircleIcon,
  RotateCwIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { documentKeys, useDeleteDocument } from "@/frontend/hooks/use-documents";
import {
  uploadDocument,
  type DocumentSummary,
  type UploadDocumentScope,
} from "@/frontend/api/documents";

type PendingUpload = {
  id: string;
  fileName: string;
  mimeType: string;
  status: "uploading" | "error";
  error?: string;
};

type DocumentSectionProps = {
  scope: UploadDocumentScope;
  documents: DocumentSummary[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  description?: string;
};

function fileTypeLabel(fileName: string): string {
  const extension = fileName.split(".").pop()?.toUpperCase();
  if (extension === "PDF" || extension === "TXT") return extension;
  return extension && extension.length <= 5 ? extension : "FILE";
}

function DocumentCard({
  document,
  isDeleting,
  onDelete,
}: {
  document: DocumentSummary;
  isDeleting: boolean;
  onDelete: () => void;
}) {
  return (
    <article className="rise-in group/document relative flex aspect-square min-w-0 flex-col rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-3 transition-[border-color,box-shadow] duration-150 hover:border-[var(--line-strong)] hover:shadow-[0_8px_22px_-18px_oklch(0.25_0.02_80_/_0.35)]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--inset)] text-[var(--ink-3)]">
          <FileTextIcon className="size-4" strokeWidth={1.5} />
        </div>
        <button
          type="button"
          aria-label={`Delete ${document.displayName}`}
          title="Delete document"
          disabled={isDeleting}
          onClick={onDelete}
          className="-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--red-tint)] hover:text-[var(--red)] focus-visible:ring-2 focus-visible:ring-[var(--red)]/30 focus-visible:outline-none disabled:opacity-50"
        >
          {isDeleting ? (
            <LoaderCircleIcon
              className="size-3.5 animate-spin"
              strokeWidth={1.75}
            />
          ) : (
            <Trash2Icon className="size-3.5" strokeWidth={1.5} />
          )}
        </button>
      </div>

      <p
        className="mt-3 line-clamp-3 min-h-0 text-[12.5px] leading-[1.35] font-medium break-words text-[var(--ink)]"
        title={document.displayName}
      >
        {document.displayName}
      </p>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        {document.mimeType && (
          <span className="rounded-[5px] bg-[var(--inset)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-3)]">
            {document.mimeType}
          </span>
        )}
      </div>
    </article>
  );
}

function PendingUploadCard({
  upload,
  onDismiss,
}: {
  upload: PendingUpload;
  onDismiss: () => void;
}) {
  const isError = upload.status === "error";

  return (
    <article
      aria-busy={!isError}
      className={`rise-in relative flex aspect-square min-w-0 flex-col rounded-[12px] border p-3 ${
        isError
          ? "border-[color-mix(in_srgb,var(--red)_30%,var(--line))] bg-[var(--red-tint)]"
          : "border-dashed border-[var(--line-strong)] bg-[var(--surface)]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--inset)] text-[var(--ink-3)]">
          {isError ? (
            <FileTextIcon className="size-4" strokeWidth={1.5} />
          ) : (
            <LoaderCircleIcon
              className="size-4 animate-spin"
              strokeWidth={1.75}
            />
          )}
        </div>
        {isError && (
          <button
            type="button"
            aria-label={`Dismiss failed upload ${upload.fileName}`}
            onClick={onDismiss}
            className="-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--hover-2)] hover:text-[var(--ink)] focus-visible:ring-2 focus-visible:ring-[var(--accent)]/30 focus-visible:outline-none"
          >
            <XIcon className="size-3.5" strokeWidth={1.75} />
          </button>
        )}
      </div>

      <p
        className="mt-3 line-clamp-3 min-h-0 text-[12.5px] leading-[1.35] font-medium break-words text-[var(--ink)]"
        title={upload.fileName}
      >
        {upload.fileName}
      </p>

      <div className="mt-auto flex items-end justify-between gap-2 pt-3">
        <div className="min-w-0 flex-1">
          {isError ? (
            <p
              role="alert"
              className="line-clamp-2 text-[11px] leading-4 text-[var(--red)]"
              title={upload.error}
            >
              {upload.error ?? "Upload failed"}
            </p>
          ) : (
            <div
              role="status"
              className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-3)]"
            >
              <LoaderCircleIcon
                className="size-3.5 shrink-0 animate-spin"
                strokeWidth={1.75}
              />
              Uploading…
            </div>
          )}
        </div>
        <span className="shrink-0 rounded-[5px] bg-[var(--inset)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-3)]">
          {upload.mimeType}
        </span>
      </div>
    </article>
  );
}

export function DocumentSection({
  scope,
  documents,
  isLoading = false,
  isError = false,
  onRetry,
  description,
}: DocumentSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const queryClient = useQueryClient();
  const deleteDocument = useDeleteDocument();
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(
    null,
  );

  const scopeKey =
    "projectId" in scope
      ? `project:${scope.projectId}`
      : `conversation:${scope.conversationId}`;

  useEffect(() => {
    setPendingUploads([]);
    setStatusMessage(null);
    setActionError(null);
    setDeletingDocumentId(null);
  }, [scopeKey]);

  const invalidateScopeDocuments = async () => {
    const queryKey =
      "projectId" in scope
        ? documentKeys.project(scope.projectId)
        : documentKeys.conversation(scope.conversationId);
    await queryClient.invalidateQueries({ queryKey });
  };

  const uploadPending = async (pending: PendingUpload, file: File) => {
    try {
      const result = await uploadDocument({ file, ...scope });
      await invalidateScopeDocuments().catch(() => {});
      setPendingUploads((current) =>
        current.filter((item) => item.id !== pending.id),
      );
      setStatusMessage(
        result.reused
          ? `${result.document.displayName} was already uploaded — linked the existing document.`
          : `Uploaded ${result.document.displayName}.`,
      );
    } catch (error) {
      setPendingUploads((current) =>
        current.map((item) =>
          item.id === pending.id
            ? {
                ...item,
                status: "error",
                error:
                  error instanceof Error
                    ? error.message
                    : "Failed to upload document.",
              }
            : item,
        ),
      );
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setStatusMessage(null);
    setActionError(null);

    const pending = files.map((file) => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      mimeType: fileTypeLabel(file.name),
      status: "uploading" as const,
    }));

    setPendingUploads((current) => [...current, ...pending]);

    // Start each upload without waiting, so selecting more files or using the
    // rest of the page stays responsive while large files are processed.
    files.forEach((file, index) => {
      const entry = pending[index];
      if (entry) void uploadPending(entry, file);
    });
  };

  const handleDeleteDocument = async (document: DocumentSummary) => {
    const scopeLabel =
      "projectId" in scope ? "this project" : "this conversation";
    if (
      !window.confirm(
        `Remove "${document.displayName}" from ${scopeLabel}? If it isn't used elsewhere, the file will be deleted.`,
      )
    ) {
      return;
    }

    setActionError(null);
    setDeletingDocumentId(document.id);
    try {
      const input =
        "projectId" in scope
          ? { documentId: document.id, projectId: scope.projectId }
          : {
              documentId: document.id,
              conversationId: scope.conversationId,
            };
      await deleteDocument.mutateAsync(input);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Failed to delete document.",
      );
    } finally {
      setDeletingDocumentId(null);
    }
  };

  const pendingCards = pendingUploads.map((upload) => (
    <PendingUploadCard
      key={upload.id}
      upload={upload}
      onDismiss={() =>
        setPendingUploads((current) =>
          current.filter((item) => item.id !== upload.id),
        )
      }
    />
  ));

  const documentCards = documents.map((document) => (
    <DocumentCard
      key={document.id}
      document={document}
      isDeleting={deletingDocumentId === document.id}
      onDelete={() => void handleDeleteDocument(document)}
    />
  ));

  return (
    <section>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-medium text-[var(--ink-2)]">
            Documents
          </h2>
          {description && (
            <p className="mt-1 text-[12px] leading-5 text-[var(--ink-3)]">
              {description}
            </p>
          )}
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload documents"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon className="size-3.5" strokeWidth={1.75} />
            Upload documents
          </Button>
        </div>
      </div>

      {statusMessage && (
        <p
          role="status"
          className="mb-2 rounded-[8px] border border-[color-mix(in_srgb,var(--green)_25%,var(--line))] bg-[var(--green-tint)] px-3 py-2 text-[12.5px] text-[var(--green)]"
        >
          {statusMessage}
        </p>
      )}

      {actionError && (
        <p
          role="alert"
          className="mb-2 rounded-[8px] border border-[color-mix(in_srgb,var(--red)_25%,var(--line))] bg-[var(--red-tint)] px-3 py-2 text-[12.5px] text-[var(--red)]"
        >
          {actionError}
        </p>
      )}

      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-4">
          <p className="text-[13px] text-[var(--ink-2)]">
            Couldn&apos;t load documents
          </p>
          {onRetry && (
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCwIcon className="size-3.5" strokeWidth={1.5} />
              Retry
            </Button>
          )}
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pendingCards}
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="shimmer aspect-square rounded-[12px] border border-[var(--line)] bg-[var(--hover)]"
            />
          ))}
        </div>
      ) : documents.length === 0 && pendingUploads.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[var(--line)] bg-[var(--surface)] px-5 py-10 text-center">
          <p className="text-[13.5px] text-[var(--ink-2)]">
            No documents yet.
          </p>
          <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
            Upload PDF or TXT files to use them as context.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {pendingCards}
          {documentCards}
        </div>
      )}
    </section>
  );
}
