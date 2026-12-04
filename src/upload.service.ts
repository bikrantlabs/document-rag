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

export const uploadService = {
  upload: async (path: string) => {
    // TODO: Check if the document hash already exists in db,
    const documentHash = await hashFile(path);
    const exists = await documentRepo.findUniqueByHash(documentHash);
    if (exists) {
      logger.info("Document is already uploaded! " + path);
      return;
    }

    logger.info(`Uploading document ${path}...`);
    const document = await uploadDocument(path, documentHash);

    // Extract the text from the file.
    logger.info(`Extracting text from ${document.name}...`);
    const textExtractor = new ExtractText(
      TextExtractorFactory.create(document.type),
    );

    const parsedDocument = await textExtractor.process(document);
    if (!parsedDocument) {
      logger.error(
        `Empty or malformed document ${document.name}. Terminating Upload!`,
      );
      return;
    }

    const chunker = new FixedSizeChunker();

    logger.info(`Chunking document ${document.name} using ...` + chunker.name);
    const chunks = chunker.chunk(parsedDocument);

    // Convert all chunks to embeddings.
    logger.info("Converting chunks to embeddings");
    const chunkWithEmbeddings = await Promise.all(
      chunks.map(async (chunk) => {
        const embedding = await getEmbeddingProvider().generateEmbedding(
          chunk.text,
        );
        return {
          ...chunk,
          embedding,
        };
      }),
    );

    withTransaction(async (client) => {
      logger.info(`Inserting document ${document.name} in database`);
      const doc = await documentRepo.create(document, client);

      (logger.info("Inserting chunks in database"),
        await chunkRepo.createMany(chunkWithEmbeddings, doc.id, client));
      logger.info("Transaction Successful!");
    });
  },
};
