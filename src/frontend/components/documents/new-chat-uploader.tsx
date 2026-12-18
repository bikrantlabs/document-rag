import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { FileTextIcon, LoaderCircleIcon, PaperclipIcon, RefreshCwIcon, XIcon } from "lucide-react";
import { Button } from "@/frontend/components/ui/button";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia, AttachmentTitle } from "@/frontend/components/ui/attachment";
import { toast } from "sonner";
import { createConversation } from "@/frontend/api/createConversation";
import { useUploadDocument } from "@/frontend/hooks/use-documents";
import { useDeleteDocument } from "@/frontend/hooks/use-documents";

type NewChatUploaderProps = {
  projectId: string | null;
  projectName?: string | null;
  conversationId: string | null;
  onConversationCreated: (conversationId: string) => void;
  onUploadingChange?: (isUploading: boolean) => void;
};
type UploadItem = { id: string; file: File; state: "ready" | "uploading" | "done" | "error"; message?: string; documentId?: string; scope?: { projectId: string } | { conversationId: string } };

export function NewChatUploader({ projectId, projectName, conversationId, onConversationCreated, onUploadingChange }: NewChatUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const draftConversationIdRef = useRef<string | null>(conversationId);
  const activeUploadsRef = useRef(0);
  const upload = useUploadDocument();
  const deleteDocument = useDeleteDocument();
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => { draftConversationIdRef.current = conversationId; }, [conversationId]);

  const update = (id: string, patch: Partial<UploadItem>) => setItems((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  const uploadItem = useCallback(async (item: UploadItem) => {
    update(item.id, { state: "uploading", message: undefined });
    activeUploadsRef.current += 1;
    onUploadingChange?.(true);
    try {
      let scope: { projectId: string } | { conversationId: string };
      if (projectId) scope = { projectId };
      else {
        let activeId = draftConversationIdRef.current;
        if (!activeId) {
          const conversation = await createConversation({});
          activeId = conversation.id;
          draftConversationIdRef.current = activeId;
          onConversationCreated(activeId);
        }
        scope = { conversationId: activeId };
      }
      const result = await upload.mutateAsync({ file: item.file, ...scope });
      update(item.id, { state: "done", documentId: result.document.id, scope, message: result.reused ? "Already uploaded · linked to this chat" : "Uploaded" });
      toast.success(result.reused ? `${result.document.displayName} was already uploaded.` : `Uploaded ${result.document.displayName}.`);
    } catch (error) {
      update(item.id, { state: "error", message: error instanceof Error ? error.message : "Upload failed. Try again." });
    } finally {
      activeUploadsRef.current = Math.max(0, activeUploadsRef.current - 1);
      onUploadingChange?.(activeUploadsRef.current > 0);
    }
  }, [onConversationCreated, onUploadingChange, projectId, upload]);

  const removeItem = async (item: UploadItem) => {
    if (item.state === "uploading") return;
    if (item.documentId && item.scope) {
      try {
        await deleteDocument.mutateAsync({ ...item.scope, documentId: item.documentId });
        toast.success(`Removed ${item.file.name}.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Failed to remove ${item.file.name}.`);
        return;
      }
    }
    setItems((current) => current.filter((entry) => entry.id !== item.id));
  };

  const addFiles = (files: File[]) => {
    const accepted = files.filter((file) => /\.(pdf|txt)$/i.test(file.name));
    if (accepted.length !== files.length) toast.error("Only PDF and TXT files can be uploaded.");
    const next = accepted.map((file) => ({ id: crypto.randomUUID(), file, state: "ready" as const, message: "Ready to upload" }));
    setItems((current) => [...current, ...next]);
    next.forEach((item) => void uploadItem(item));
  };
  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ""; };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => { event.preventDefault(); setIsDragging(false); addFiles(Array.from(event.dataTransfer.files)); };

  return (
    <div className="mb-3" onDragEnter={(event) => { event.preventDefault(); setIsDragging(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false); }} onDrop={handleDrop}>
      <div className={`rounded-[12px] border border-dashed px-3 py-2 transition-colors ${isDragging ? "border-[var(--accent)] bg-[var(--hover)]" : "border-[var(--line-strong)] bg-[var(--surface)]"}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 text-[12px] text-[var(--ink-3)]"><PaperclipIcon className="size-3.5 shrink-0" />Drop PDF or TXT files here, or</div>
          <input ref={inputRef} type="file" multiple accept=".pdf,.txt,application/pdf,text/plain" onChange={handleFiles} className="hidden" aria-label="Upload documents to new chat" />
          <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()} className="h-7 shrink-0 gap-1.5 bg-[var(--surface)] text-[12px]"><PaperclipIcon className="size-3.5" />Choose files</Button>
        </div>
        {items.length > 0 && <AttachmentGroup className="mt-2 flex-col gap-1.5 overflow-visible py-0">
          {items.map((item) => <Attachment key={item.id} state={item.state === "ready" ? "idle" : item.state === "done" ? "done" : item.state} className="w-full rounded-[10px] bg-[var(--surface)]">
            <AttachmentMedia><FileTextIcon /></AttachmentMedia>
            <AttachmentContent><AttachmentTitle>{item.file.name}</AttachmentTitle><AttachmentDescription>{item.state === "uploading" ? "Uploading…" : item.message}</AttachmentDescription></AttachmentContent>
            <AttachmentActions>
              {item.state === "uploading" ? <span className="px-2"><LoaderCircleIcon className="size-4 animate-spin" /></span> : null}
              {item.state === "error" ? <AttachmentAction aria-label={`Retry ${item.file.name}`} onClick={() => void uploadItem(item)}><RefreshCwIcon /></AttachmentAction> : null}
              <AttachmentAction aria-label={`Delete ${item.file.name}`} title="Delete document" disabled={item.state === "uploading" || deleteDocument.isPending} onClick={() => void removeItem(item)}><XIcon /></AttachmentAction>
            </AttachmentActions>
          </Attachment>)}
        </AttachmentGroup>}
      </div>
      <p className="mt-1.5 text-[11px] text-[var(--ink-3)]">{projectId ? `Files are shared with ${projectName ?? "this project"}.` : "Files are attached to this conversation."}</p>
    </div>
  );
}
