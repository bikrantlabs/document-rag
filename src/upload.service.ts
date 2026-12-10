import { rm } from "node:fs/promises";
import { FixedSizeChunker } from "./chunking/chunkers/fixed-size-chunker";
import { getEmbeddingProvider } from "./ai/providers";
import { ExtractText } from "./ingestion/extract-text";
import { TextExtractorFactory } from "./ingestion/extractors/text-extractor.factory";
import { uploadDocument } from "./ingestion/upload";
import { withTransaction } from "./lib/db";
import { logger } from "./lib/logger";
import { chunkRepo } from "./repository/chunk.repo";
import { documentRepo } from "./repository/document.repo";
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

export const uploadService = {
  upload: async (path: string) => {
    const documentHash = await hashFile(path);
    const exists = await documentRepo.findUniqueByHash(documentHash);
    if (exists) {
      logger.info("Document is already uploaded! " + path);
      return;
    }

    logger.info(`Uploading document ${path}...`);
    const document = await uploadDocument(path, documentHash);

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

      await withTransaction(async (client) => {
        logger.info(`Inserting document ${document.name} in database`);
        const doc = await documentRepo.create(document, client);

        logger.info("Inserting chunks in database");
        await chunkRepo.createMany(chunkWithEmbeddings, doc.id, client);
        logger.info("Transaction Successful!");
      });
    } catch (error) {
      await rm(document.destinationPath, { force: true }).catch(() => {});
      throw error;
    }
  },
};
