import { rm } from "node:fs/promises";
import { extname } from "node:path";
import { FixedSizeChunker } from "./chunking/chunkers/fixed-size-chunker";
import { getEmbeddingProvider } from "./ai/providers";
import { ExtractText } from "./ingestion/extract-text";
import { getSupportedDocumentTypeFromExtension } from "./ingestion/get-document-type";
import { TextExtractorFactory } from "./ingestion/extractors/text-extractor.factory";
import { uploadDocument } from "./ingestion/upload";
import { getDb, withTransaction, type Trx } from "./lib/db";
import { logger } from "./lib/logger";
import { chunkRepo } from "./repository/chunk.repo";
import { documentRepo, type StoredDocument } from "./repository/document.repo";
import { hashFile } from "./utils/hash-file";

const EMBEDDING_CONCURRENCY = 5;

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (index < items.length) {
        const currentIndex = index++;
        results[currentIndex] = await fn(items[currentIndex]!);
      }
    },
  );

  await Promise.all(workers);
  return results;
}

export type UploadScope =
  | { projectId: string }
  | { conversationId: string };

export type UploadInput = {
  sourcePath: string;
  displayName?: string;
  projectId?: string | null;
  conversationId?: string | null;
};

export type UploadResult = {
  document: StoredDocument;
  reused: boolean;
};

export function resolveUploadScope(input: {
  projectId?: string | null;
  conversationId?: string | null;
}): UploadScope {
  const projectId = input.projectId ?? null;
  const conversationId = input.conversationId ?? null;

  if (Boolean(projectId) === Boolean(conversationId)) {
    throw new Error(
      "Upload requires exactly one of projectId or conversationId.",
    );
  }

  return projectId
    ? { projectId }
    : { conversationId: conversationId as string };
}

const linkDocumentToScope = async (
  documentId: string,
  scope: UploadScope,
  trx?: Trx,
) => {
  if ("projectId" in scope) {
    await documentRepo.linkToProject(scope.projectId, documentId, trx);
  } else {
    await documentRepo.linkToConversation(scope.conversationId, documentId, trx);
  }
};

const assertScopeTargetExists = async (scope: UploadScope) => {
  if ("projectId" in scope) {
    const project = await getDb()("projects")
      .select("id")
      .where({ id: scope.projectId })
      .first();
    if (!project) throw new Error(`Project not found: ${scope.projectId}`);
  } else {
    const conversation = await getDb()("conversations")
      .select("id")
      .where({ id: scope.conversationId })
      .first();
    if (!conversation) {
      throw new Error(`Conversation not found: ${scope.conversationId}`);
    }
  }
};

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

export const uploadService = {
  upload: async (input: UploadInput): Promise<UploadResult> => {
    const scope = resolveUploadScope(input);
    const originalName = input.displayName ?? input.sourcePath;
    const extension = extname(originalName).toLowerCase();

    if (!getSupportedDocumentTypeFromExtension(extension)) {
      throw new Error(
        `Unsupported file type "${extension}". Only supported document types are allowed.`,
      );
    }

    await assertScopeTargetExists(scope);

    const documentHash = await hashFile(input.sourcePath);
    const existing = await documentRepo.findByHash(documentHash);
    if (existing) {
      await linkDocumentToScope(existing.id, scope);
      logger.info(
        `Document already exists, linked to scope: ${originalName}`,
      );
      return { document: existing, reused: true };
    }

    logger.info(`Uploading document ${originalName}...`);
    const document = await uploadDocument(
      input.sourcePath,
      documentHash,
      input.displayName,
    );

    try {
      // Extract the text from the file.
      logger.info(`Extracting text from ${document.name}...`);
      const textExtractor = new ExtractText(
        TextExtractorFactory.create(document.type),
      );

      const parsedDocument = await textExtractor.process(document);
      if (!parsedDocument) {
        throw new Error(
          `Empty or malformed document ${document.name}. Terminating Upload!`,
        );
      }

      const chunker = new FixedSizeChunker();

      logger.info(`Chunking document ${document.name} using ...` + chunker.name);
      const chunks = chunker.chunk(parsedDocument);

      // Convert all chunks to embeddings with bounded concurrency.
      logger.info("Converting chunks to embeddings");
      const chunkWithEmbeddings = await mapWithConcurrency(
        chunks,
        EMBEDDING_CONCURRENCY,
        async (chunk) => {
          const embedding = await getEmbeddingProvider().generateEmbedding(
            chunk.text,
          );
          return {
            ...chunk,
            embedding,
          };
        },
      );

      const created = await withTransaction(async (client) => {
        logger.info(`Inserting document ${document.name} in database`);
        const doc = await documentRepo.create(document, client);

        logger.info("Inserting chunks in database");
        await chunkRepo.createMany(chunkWithEmbeddings, doc.id, client);
        await linkDocumentToScope(doc.id, scope, client);
        logger.info("Transaction Successful!");
        return doc;
      });

      return { document: created, reused: false };
    } catch (error) {
      await rm(document.destinationPath, { force: true }).catch(() => {});

      // Two uploads of the same content can race past the initial hash check.
      // The loser rolls back, cleans up its copy, and links the winner.
      if (isUniqueViolation(error)) {
        const winner = await documentRepo.findByHash(documentHash);
        if (winner) {
          await linkDocumentToScope(winner.id, scope);
          return { document: winner, reused: true };
        }
      }

      throw error;
    }
  },
};
