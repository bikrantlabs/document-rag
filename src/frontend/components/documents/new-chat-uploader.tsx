import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { PaperclipIcon } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { toast } from "sonner";
import { createConversation } from "@/frontend/api/createConversation";
import { useUploadDocument } from "@/frontend/hooks/use-documents";

type NewChatUploaderProps = {
  projectId: string | null;
  projectName?: string | null;
  conversationId: string | null;
  onConversationCreated: (conversationId: string) => void;
  onUploadingChange?: (isUploading: boolean) => void;
};

export function NewChatUploader({
  projectId,
  projectName,
  conversationId,
  onConversationCreated,
  onUploadingChange,
}: NewChatUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const draftConversationIdRef = useRef<string | null>(conversationId);
  const upload = useUploadDocument();
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    draftConversationIdRef.current = conversationId;
  }, [conversationId]);

  const handleFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;

    setIsUploading(true);
    onUploadingChange?.(true);

    try {
      for (const file of files) {
        try {
          let scope: { projectId: string } | { conversationId: string };

          if (projectId) {
            scope = { projectId };
          } else {
            let activeConversationId = draftConversationIdRef.current;
            if (!activeConversationId) {
              const conversation = await createConversation({});
              activeConversationId = conversation.id;
              draftConversationIdRef.current = activeConversationId;
              onConversationCreated(activeConversationId);
            }
            scope = { conversationId: activeConversationId };
          }

          const result = await upload.mutateAsync({ file, ...scope });
          toast.success(
            result.reused
              ? `${result.document.displayName} was already uploaded — linked the existing document.`
              : `Uploaded ${result.document.displayName}.`,
          );
        } catch (error) {
          toast.error(
            error instanceof Error
              ? error.message
              : `Failed to upload ${file.name}.`,
          );
        }
      }
    } finally {
      setIsUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.txt,application/pdf,text/plain"
          onChange={(event) => void handleFiles(event)}
          className="hidden"
          aria-label="Upload documents to new chat"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => inputRef.current?.click()}
          className="h-8 gap-1.5 bg-[var(--surface)] text-[12.5px]"
        >
          <PaperclipIcon className="size-3.5" strokeWidth={1.75} />
          {isUploading ? "Uploading…" : "Attach PDF or TXT"}
        </Button>
        <span className="text-[12px] text-[var(--ink-3)]">
          {projectId
            ? `Files attached here are added to ${projectName ?? "this project"}.`
            : "Files are added to this conversation."}
        </span>
      </div>

    </div>
  );
}
