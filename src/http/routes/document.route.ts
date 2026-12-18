import { Hono } from "hono";
import { rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { getSupportedDocumentTypeFromExtension } from "@/src/ingestion/get-document-type";
import { conversationRepo } from "@/src/modules/conversations/conversation.repo";
import { projectRepo } from "@/src/modules/projects/project.repo";
import { documentRepo } from "@/src/repository/document.repo";
import { uploadService } from "@/src/upload.service";
import {
  conversationDocumentParamSchema,
  projectDocumentParamSchema,
  uploadScopeSchema,
} from "../schema/document";
import { removeDocumentFromScopeUseCase } from "@/src/modules/documents/remove-document-from-scope.usecase";
import { conversationIdParamSchema } from "../schema/conversation";
import { projectIdParamSchema } from "../schema/project";

const documentRoute = new Hono();

const fieldValue = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
};

const uploadedFile = (value: unknown): File | null => {
  if (value instanceof File) return value.size > 0 ? value : null;
  if (Array.isArray(value)) {
    return value.find((item): item is File => item instanceof File && item.size > 0) ?? null;
  }
  return null;
};

documentRoute.post("/documents", async (c) => {
  const body = await c.req.parseBody();
  const projectId = fieldValue(body.projectId) || undefined;
  const conversationId = fieldValue(body.conversationId) || undefined;

  const parsedScope = uploadScopeSchema.safeParse({
    projectId,
    conversationId,
  });
  if (!parsedScope.success) {
    return c.json(
      { error: parsedScope.error.issues[0]?.message ?? "Invalid scope." },
      400,
    );
  }

  const file = uploadedFile(body.file);
  if (!file) {
    return c.json({ error: "A non-empty file field is required." }, 400);
  }

  const extension = extname(file.name).toLowerCase();
  if (!getSupportedDocumentTypeFromExtension(extension)) {
    return c.json(
      {
        error: `Unsupported file type "${extension}". Only .pdf and .txt are allowed.`,
      },
      415,
    );
  }

  const scope = parsedScope.data;
  if (scope.projectId) {
    if (!(await projectRepo.findById(scope.projectId))) {
      return c.json({ error: `Project not found: ${scope.projectId}` }, 404);
    }
  } else if (scope.conversationId) {
    if (!(await conversationRepo.findById(scope.conversationId))) {
      return c.json(
        { error: `Conversation not found: ${scope.conversationId}` },
        404,
      );
    }
  }

  const tempPath = join(
    tmpdir(),
    `document-upload-${crypto.randomUUID()}${extension}`,
  );

  try {
    await writeFile(tempPath, Buffer.from(await file.arrayBuffer()));
    const result = await uploadService.upload({
      sourcePath: tempPath,
      displayName: file.name,
      projectId: scope.projectId,
      conversationId: scope.conversationId,
    });

    return c.json(
      {
        document: {
          id: result.document.id,
          name: result.document.name,
          displayName: result.document.displayName,
          mimeType: result.document.type,
        },
        scope: scope.projectId
          ? { projectId: scope.projectId }
          : { conversationId: scope.conversationId },
        reused: result.reused,
      },
      result.reused ? 200 : 201,
    );
  } finally {
    await rm(tempPath, { force: true }).catch(() => {});
  }
});

documentRoute.get(
  "/projects/:projectId/documents",
  async (c) => {
    const parsed = projectIdParamSchema.safeParse(c.req.param());
    if (!parsed.success) {
      return c.json({ error: "Invalid projectId." }, 400);
    }
    const { projectId } = parsed.data;
    if (!(await projectRepo.findById(projectId))) {
      return c.json({ error: `Project not found: ${projectId}` }, 404);
    }
    return c.json({ items: await documentRepo.listByProject(projectId) });
  },
);

documentRoute.get(
  "/conversations/:conversationId/documents",
  async (c) => {
    const parsed = conversationIdParamSchema.safeParse(c.req.param());
    if (!parsed.success) {
      return c.json({ error: "Invalid conversationId." }, 400);
    }
    const { conversationId } = parsed.data;
    if (!(await conversationRepo.findById(conversationId))) {
      return c.json(
        { error: `Conversation not found: ${conversationId}` },
        404,
      );
    }
    return c.json({
      items: await documentRepo.listByConversation(conversationId),
    });
  },
);

documentRoute.delete(
  "/projects/:projectId/documents/:documentId",
  async (c) => {
    const parsed = projectDocumentParamSchema.safeParse(c.req.param());
    if (!parsed.success) {
      return c.json({ error: "Invalid projectId or documentId." }, 400);
    }
    const { projectId, documentId } = parsed.data;
    if (!(await projectRepo.findById(projectId))) {
      return c.json({ error: `Project not found: ${projectId}` }, 404);
    }
    const removed = await removeDocumentFromScopeUseCase(
      { projectId },
      documentId,
    );
    if (!removed) {
      return c.json(
        { error: `Document not found in project: ${documentId}` },
        404,
      );
    }
    return c.body(null, 204);
  },
);

documentRoute.delete(
  "/conversations/:conversationId/documents/:documentId",
  async (c) => {
    const parsed = conversationDocumentParamSchema.safeParse(c.req.param());
    if (!parsed.success) {
      return c.json({ error: "Invalid conversationId or documentId." }, 400);
    }
    const { conversationId, documentId } = parsed.data;
    if (!(await conversationRepo.findById(conversationId))) {
      return c.json(
        { error: `Conversation not found: ${conversationId}` },
        404,
      );
    }
    const removed = await removeDocumentFromScopeUseCase(
      { conversationId },
      documentId,
    );
    if (!removed) {
      return c.json(
        { error: `Document not found in conversation: ${documentId}` },
        404,
      );
    }
    return c.body(null, 204);
  },
);

export { documentRoute };
