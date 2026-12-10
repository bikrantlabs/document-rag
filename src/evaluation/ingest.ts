import { getEmbeddingProvider } from "../ai/providers";
import { FixedSizeChunker } from "../chunking/chunkers/fixed-size-chunker";
import type { Chunk, ChunkWithEmbedding } from "../chunking/chunkers/chunking.interface";
import { withTransaction } from "../lib/db";
import { logger } from "../lib/logger";
import { loadScifactCorpus } from "./dataset";
import { getEmbeddingModelName, mapWithConcurrency } from "./embedding";
import { evalRepo, type EvalDocumentInput } from "./eval-repo";
import { ensureEvalTables } from "./eval-schema";

const DEFAULT_EMBEDDING_CONCURRENCY = 8;

export type IngestOptions = {
  concurrency?: number;
};

export type IngestStats = {
  /** Documents newly embedded and inserted in this run. */
  documents: number;
  /** Chunks newly embedded and inserted in this run. */
  chunks: number;
  /** Documents that were already present and were not re-embedded. */
  skipped: number;
  /** Documents skipped because their text was empty. */
  empty: number;
};

function toInput(document: {
  corpusId: string;
  title: string | null;
  text: string;
}): EvalDocumentInput {
  return {
    corpusId: document.corpusId,
    title: document.title,
    content: document.text,
    embeddingModel: getEmbeddingModelName(),
  };
}

/**
 * Ingests the SciFact corpus into `eval_documents` / `eval_chunks`.
 *
 * Existing `corpus_id`s are skipped, which makes repeated evaluation runs
 * embedding-free. If the configured embedding model differs from the one the
 * corpus was ingested with, this throws instead of mixing vector spaces; run
 * `bun src/evaluation/reset.ts` in that case.
 *
 * When called without arguments it reads `dataset/scifact/corpus.jsonl`.
 */
export async function ingest(
  documents?: Array<{
    corpusId: string;
    title: string | null;
    text: string;
  }>,
  options: IngestOptions = {},
): Promise<IngestStats> {
  await ensureEvalTables();

  const model = getEmbeddingModelName();
  const existingModels = await evalRepo.findEmbeddingModels();
  const staleModels = existingModels.filter((existing) => existing !== model);

  if (staleModels.length > 0) {
    throw new Error(
      `The eval corpus was embedded with "${staleModels.join(", ")}" but the active model is "${model}". ` +
        `Run "bun src/evaluation/reset.ts" to drop the eval tables and re-embed the corpus.`,
    );
  }

  const corpus = documents ?? (await loadScifactCorpus());
  const existingIds = await evalRepo.findExistingCorpusIds();
  const pending = corpus.filter((document) => !existingIds.has(document.corpusId));

  const stats: IngestStats = {
    documents: 0,
    chunks: 0,
    skipped: corpus.length - pending.length,
    empty: 0,
  };

  if (pending.length === 0) {
    logger.info(
      `Eval corpus is already ingested (${corpus.length} documents, ${stats.skipped} skipped).`,
    );
    return stats;
  }

  logger.info(
    `Ingesting ${pending.length} documents (${stats.skipped} already present) with ${model}...`,
  );

  const chunker = new FixedSizeChunker();
  const concurrency = options.concurrency ?? DEFAULT_EMBEDDING_CONCURRENCY;

  for (const [index, document] of pending.entries()) {
    const text = document.title
      ? `${document.title}\n${document.text}`
      : document.text;

    if (text.trim().length === 0) {
      stats.empty++;
      continue;
    }

    const chunks: Chunk[] = chunker.chunk({ text, totalPages: 0 });

    if (chunks.length === 0) {
      stats.empty++;
      continue;
    }

    const embeddedChunks: ChunkWithEmbedding[] = await mapWithConcurrency(
      chunks,
      concurrency,
      async (chunk) => ({
        ...chunk,
        embedding:
          await getEmbeddingProvider().generateEmbedding(chunk.text),
      }),
    );

    await withTransaction(async (trx) => {
      await evalRepo.insertDocument(toInput(document), embeddedChunks, trx);
    });

    stats.documents++;
    stats.chunks += embeddedChunks.length;

    if ((index + 1) % 25 === 0 || index + 1 === pending.length) {
      logger.info(
        `Embedded ${index + 1}/${pending.length} documents (${stats.chunks} chunks)...`,
      );
    }
  }

  logger.info(
    `Ingest complete: ${stats.documents} documents, ${stats.chunks} chunks, ` +
      `${stats.skipped} skipped, ${stats.empty} empty.`,
  );

  return stats;
}
