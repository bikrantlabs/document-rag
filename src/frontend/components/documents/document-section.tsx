import { useRef, useState, type ChangeEvent } from "react";
import {
  FileTextIcon,
  RotateCwIcon,
  UploadIcon,
} from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import {
  useUploadDocument,
} from "@/frontend/hooks/use-documents";
import type {
  DocumentSummary,
  UploadDocumentScope,
} from "@/frontend/api/documents";

type DocumentSectionProps = {
  scope: UploadDocumentScope;
  documents: DocumentSummary[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  description?: string;
};

export function DocumentSection({
  scope,
  documents,
  isLoading = false,
  isError = false,
  onRetry,
  description,
}: DocumentSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const upload = useUploadDocument();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatusMessage(null);
    setUploadError(null);

    try {
      const result = await upload.mutateAsync({
        file,
        ...scope,
      });
      setStatusMessage(
        result.reused
          ? `${result.document.displayName} was already uploaded — linked the existing document.`
          : `Uploaded ${result.document.displayName}.`,
      );
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Failed to upload document.",
      );
    }
  };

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
            accept=".pdf,.txt,application/pdf,text/plain"
            onChange={(event) => void handleFileChange(event)}
            className="hidden"
            aria-label="Upload document"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={upload.isPending}
            onClick={() => inputRef.current?.click()}
          >
            <UploadIcon className="size-3.5" strokeWidth={1.75} />
            {upload.isPending ? "Uploading…" : "Upload document"}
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

      {uploadError && (
        <p
          role="alert"
          className="mb-2 rounded-[8px] border border-[color-mix(in_srgb,var(--red)_25%,var(--line))] bg-[var(--red-tint)] px-3 py-2 text-[12.5px] text-[var(--red)]"
        >
          {uploadError}
        </p>
      )}

      <div className="overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--surface)]">
        {isLoading && (
          <div className="flex flex-col gap-3 p-4">
            {Array.from({ length: 2 }).map((_, index) => (
              <div
                key={index}
                className="shimmer h-8 rounded-[7px] bg-[var(--hover)]"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-start gap-3 p-4">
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
        )}

        {!isLoading && !isError && documents.length === 0 && (
          <div className="px-5 py-8 text-center">
            <p className="text-[13.5px] text-[var(--ink-2)]">
              No documents yet.
            </p>
            <p className="mt-1 text-[12.5px] text-[var(--ink-3)]">
              Upload a PDF or TXT file to use it as context.
            </p>
          </div>
        )}

        {!isLoading &&
          !isError &&
          documents.map((document) => (
            <div
              key={document.id}
              className="flex items-center gap-3 border-b border-[var(--line-soft)] px-4 py-3 text-[13px] text-[var(--ink-2)] last:border-b-0"
            >
              <FileTextIcon
                className="size-4 shrink-0 text-[var(--ink-3)]"
                strokeWidth={1.5}
              />
              <span className="min-w-0 flex-1 truncate text-[var(--ink)]">
                {document.displayName}
              </span>
              {document.mimeType && (
                <span className="rounded-[5px] bg-[var(--inset)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--ink-3)]">
                  {document.mimeType}
                </span>
              )}
            </div>
          ))}
      </div>
    </section>
  );
}
