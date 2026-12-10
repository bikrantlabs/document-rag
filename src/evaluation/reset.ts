import { config as loadEnv } from "dotenv";
import { loadConfig } from "../config/config";
import { connectDB, getDb } from "../lib/db";
import { logger } from "../lib/logger";
import { DEFAULT_SCIFACT_DIR, loadScifactCorpus } from "./dataset";
import { probeEmbeddingDimension } from "./embedding";
import { createEvalTables, dropEvalTables } from "./eval-schema";
import { ingest, type IngestStats } from "./ingest";

export type ResetEvaluationOptions = {
  datasetDir?: string;
  concurrency?: number;
};

/**
 * Drops `eval_documents` / `eval_chunks`, recreates them with the active
 * embedding model's vector dimension, and re-embeds the whole SciFact corpus.
 *
 * Run this after changing the embedding model:
 *   bun src/evaluation/reset.ts
 */
export async function resetEvaluation(
  options: ResetEvaluationOptions = {},
): Promise<IngestStats> {
  const datasetDir = options.datasetDir ?? DEFAULT_SCIFACT_DIR;

  // Probe before dropping so a provider failure leaves the existing corpus intact.
  const dimension = await probeEmbeddingDimension();
  const corpus = await loadScifactCorpus(datasetDir);

  logger.info(`Dropping eval tables...`);
  await dropEvalTables();

  logger.info(`Recreating eval tables with vector(${dimension})...`);
  await createEvalTables({ dimension });

  const stats = await ingest(corpus, { concurrency: options.concurrency });

  logger.info(
    `Eval reset complete: ${stats.documents} documents and ${stats.chunks} chunks re-embedded.`,
  );

  return stats;
}

async function main(): Promise<void> {
  loadEnv({
    path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
  });
  loadConfig();
  await connectDB();

  try {
    await resetEvaluation();
  } finally {
    await getDb().destroy();
  }
}

if (import.meta.main) {
  await main();
}
