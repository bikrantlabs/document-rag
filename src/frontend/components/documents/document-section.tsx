import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  FileTextIcon,
  LoaderCircleIcon,
  RotateCwIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { ConfirmDialog } from "@/frontend/components/ui/alert-dialog";
import { toast } from "sonner";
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
    <article className="group/document relative flex min-w-0 items-center gap-3 border-b border-[var(--line-soft)] px-4 py-3 last:border-b-0 transition-colors hover:bg-[var(--hover)]">
      <FileTextIcon className="size-4 shrink-0 text-[var(--ink-3)]" strokeWidth={1.5} />
      <div className="flex min-w-0 flex-1 items-center gap-2 pr-10">
        <span className="truncate text-[13.5px] text-[var(--ink-2)]" title={document.displayName}>{document.displayName}</span>
        <span className="shrink-0 rounded-[5px] bg-[var(--inset)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-3)]">{document.mimeType || fileTypeLabel(document.displayName)}</span>
      </div>
      <button
          type="button"
          aria-label={`Delete ${document.displayName}`}
          title="Delete document"
          disabled={isDeleting}
          onClick={onDelete}
          className="absolute right-2 flex size-7 shrink-0 items-center justify-center rounded-[6px] text-[var(--ink-3)] transition-colors hover:bg-[var(--red-tint)] hover:text-[var(--red)] focus-visible:ring-2 focus-visible:ring-[var(--red)]/30 focus-visible:outline-none disabled:opacity-50"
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
    </article>
  );
}

function PendingUploadCard({
  upload,
}: {
  upload: PendingUpload;
}) {
  return (
    <article aria-busy="true" className="flex min-w-0 items-center gap-3 border-b border-[var(--line-soft)] px-4 py-3 last:border-b-0">
      <LoaderCircleIcon className="size-4 shrink-0 animate-spin text-[var(--ink-3)]" strokeWidth={1.75} />
      <span className="min-w-0 flex-1 truncate text-[13.5px] text-[var(--ink-2)]" title={upload.fileName}>{upload.fileName}</span>
      <span role="status" className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-[var(--ink-3)]">Uploading · {upload.mimeType}</span>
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
  const [deletingDocumentId, setDeletingDocumentId] = useState<string | null>(
    null,
  );
  const [documentToDelete, setDocumentToDelete] =
    useState<DocumentSummary | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const scopeKey =
    "projectId" in scope
      ? `project:${scope.projectId}`
      : `conversation:${scope.conversationId}`;

  useEffect(() => {
    setPendingUploads([]);
    setDeletingDocumentId(null);
    setDocumentToDelete(null);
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
      toast.success(
        result.reused
          ? `${result.document.displayName} was already uploaded — linked the existing document.`
          : `Uploaded ${result.document.displayName}.`,
      );
    } catch (error) {
      setPendingUploads((current) =>
        current.filter((item) => item.id !== pending.id),
      );
      toast.error(
        error instanceof Error ? error.message : "Failed to upload document.",
      );
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    const accepted = files.filter((file) => /\.(pdf|txt)$/i.test(file.name));
    if (accepted.length !== files.length) toast.error("Only PDF and TXT files can be uploaded.");

    const pending = accepted.map((file) => ({
      id: crypto.randomUUID(),
      fileName: file.name,
      mimeType: fileTypeLabel(file.name),
    }));

    setPendingUploads((current) => [...current, ...pending]);

    // Start each upload without waiting, so selecting more files or using the
    // rest of the page stays responsive while large files are processed.
    accepted.forEach((file, index) => {
      const entry = pending[index];
      if (entry) void uploadPending(entry, file);
    });
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const files = Array.from(event.dataTransfer.files);
    if (!files.length) return;
    const accepted = files.filter((file) => /\.(pdf|txt)$/i.test(file.name));
    if (accepted.length !== files.length) toast.error("Only PDF and TXT files can be uploaded.");
    const pending = accepted.map((file) => ({ id: crypto.randomUUID(), fileName: file.name, mimeType: fileTypeLabel(file.name) }));
    setPendingUploads((current) => [...current, ...pending]);
    accepted.forEach((file, index) => { const entry = pending[index]; if (entry) void uploadPending(entry, file); });
  };

  const handleDeleteDocument = async () => {
    const document = documentToDelete;
    if (!document) return;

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
      setDocumentToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete document.",
      );
    } finally {
      setDeletingDocumentId(null);
    }
  };

  const pendingCards = pendingUploads.map((upload) => (
    <PendingUploadCard key={upload.id} upload={upload} />
  ));

  const documentCards = documents.map((document) => (
    <DocumentCard
      key={document.id}
      document={document}
      isDeleting={deletingDocumentId === document.id}
      onDelete={() => setDocumentToDelete(document)}
    />
  ));

  return (
    <section onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false); }} onDrop={handleDrop}>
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
        <div className="hidden">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload documents"
          />
        </div>
      </div>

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
        <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface)]">
          {pendingCards}
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="shimmer h-11 border-b border-[var(--line-soft)] bg-[var(--hover)]"
            />
          ))}
        </div>
      ) : (
        <div className={`rounded-[16px] border border-dashed p-2 transition-colors ${isDragging ? "border-[var(--accent)] bg-[var(--hover)] ring-2 ring-[var(--accent)]/15" : "border-[var(--line-strong)] bg-[var(--surface)]"}`}>
          {documents.length === 0 && pendingUploads.length === 0 ? (
            <button type="button" onClick={() => inputRef.current?.click()} className="group flex min-h-44 w-full flex-col items-center justify-center rounded-[11px] px-5 py-7 text-center transition-colors hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40">
              <svg aria-hidden="true" viewBox="0 0 92 76" className="mb-4 h-[76px] w-[92px] transition-transform group-hover:-translate-y-0.5">
                <rect x="11" y="12" width="52" height="54" rx="10" fill="var(--inset)" stroke="var(--line-strong)" />
                <path d="M23 28h26M23 36h20M23 44h16" stroke="var(--ink-3)" strokeWidth="2" strokeLinecap="round" opacity=".7" />
                <path d="M48 7h25a9 9 0 0 1 9 9v34a9 9 0 0 1-9 9H48a9 9 0 0 1-9-9V16a9 9 0 0 1 9-9Z" fill="var(--surface)" stroke="var(--line-strong)" />
                <path d="M50 25h21M50 33h17" stroke="var(--ink-3)" strokeWidth="2" strokeLinecap="round" opacity=".7" />
                <circle cx="71" cy="57" r="12" fill="var(--accent)" stroke="var(--surface)" strokeWidth="3" />
                <path d="M71 51v12M65 57h12" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span className="text-[14px] font-medium text-[var(--ink)]">Drop files to add project knowledge</span>
              <span className="mt-1 text-[12.5px] text-[var(--ink-3)]">or <span className="text-[var(--accent-ink)] underline underline-offset-2">browse files</span> · PDF and TXT, multiple files supported</span>
            </button>
          ) : (
            <>
              <div className="overflow-hidden rounded-[12px] border border-[var(--line)] bg-[var(--surface)]">
                {pendingCards}
                {documentCards}
              </div>
              <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 flex min-h-14 w-full items-center justify-center gap-2 rounded-[11px] px-4 text-[12.5px] text-[var(--ink-3)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/40">
                <UploadIcon className="size-4" strokeWidth={1.6} />Drop more files here or <span className="text-[var(--accent-ink)] underline underline-offset-2">browse</span>
              </button>
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={documentToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setDocumentToDelete(null);
        }}
        title="Remove document?"
        description={
          documentToDelete
            ? `“${documentToDelete.displayName}” will be removed from ${
                "projectId" in scope ? "this project" : "this conversation"
              }. If it isn’t used elsewhere, the file will be deleted.`
            : ""
        }
        confirmLabel="Remove document"
        pendingLabel="Removing…"
        isPending={deletingDocumentId !== null}
        icon={Trash2Icon}
        onConfirm={() => void handleDeleteDocument()}
      />
    </section>
  );
}
