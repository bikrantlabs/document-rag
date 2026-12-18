export type DocumentSummary = {
  id: string;
  name: string;
  displayName: string;
  mimeType: "PDF" | "TXT" | null;
  createdAt: string;
};

export type UploadDocumentScope =
  | { projectId: string }
  | { conversationId: string };

export type UploadDocumentResult = {
  document: {
    id: string;
    name: string;
    displayName: string;
    mimeType: "PDF" | "TXT";
  };
  scope: UploadDocumentScope;
  reused: boolean;
};

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const payload = (await res.json()) as { error?: string };
    return payload.error ?? fallback;
  } catch {
    return fallback;
  }
}

export async function getProjectDocuments(
  projectId: string,
): Promise<{ items: DocumentSummary[] }> {
  const res = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/documents`,
  );
  if (!res.ok) {
    throw new Error(
      await parseError(
        res,
        `Failed to fetch project documents (${res.status})`,
      ),
    );
  }
  return res.json();
}

export async function getConversationDocuments(
  conversationId: string,
): Promise<{ items: DocumentSummary[] }> {
  const res = await fetch(
    `/api/conversations/${encodeURIComponent(conversationId)}/documents`,
  );
  if (!res.ok) {
    throw new Error(
      await parseError(
        res,
        `Failed to fetch conversation documents (${res.status})`,
      ),
    );
  }
  return res.json();
}

export async function uploadDocument(
  input: UploadDocumentScope & { file: File },
): Promise<UploadDocumentResult> {
  const form = new FormData();
  form.set("file", input.file);
  if ("projectId" in input) {
    form.set("projectId", input.projectId);
  } else {
    form.set("conversationId", input.conversationId);
  }

  const res = await fetch("/api/documents", {
    method: "POST",
    body: form,
  });
  if (!res.ok) {
    throw new Error(
      await parseError(res, `Failed to upload document (${res.status})`),
    );
  }
  return res.json();
}

export async function deleteProjectDocument(
  projectId: string,
  documentId: string,
): Promise<void> {
  const res = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    throw new Error(
      await parseError(
        res,
        `Failed to delete document (${res.status})`,
      ),
    );
  }
}

export async function deleteConversationDocument(
  conversationId: string,
  documentId: string,
): Promise<void> {
  const res = await fetch(
    `/api/conversations/${encodeURIComponent(conversationId)}/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    throw new Error(
      await parseError(
        res,
        `Failed to delete document (${res.status})`,
      ),
    );
  }
}
