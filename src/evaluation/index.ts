import { config as loadEnv } from "dotenv";
import { getConfig, loadConfig } from "../config/config";
import { connectDB, getDb } from "../lib/db";
import { logger } from "../lib/logger";
import {
  loadScifactDataset,
  DEFAULT_SCIFACT_DIR,
  type ScifactSplit,
} from "./dataset";
import { ensureEvalTables } from "./eval-schema";
import { ingest, type IngestStats } from "./ingest";
import {
  aggregateMetrics,
  evaluateQuery,
  rankDocuments,
  type AggregateMetrics,
  type QueryEvaluation,
} from "./metrics";
import { retrieve, type RetrieveOptions } from "./retrieve";

export type RunEvaluationOptions = {
  datasetDir?: string;
  split?: ScifactSplit;
  /** Useful for a quick smoke test; omit to evaluate every query. */
  limitQueries?: number;
  retrieve?: RetrieveOptions;
};

export type EvaluationReport = {
  dataset: "scifact";
  split: ScifactSplit;
  embeddingModel: string;
  queryCount: number;
  ingest: IngestStats;
  metrics: AggregateMetrics;
  perQuery: QueryEvaluation[];
};

/**
 * Creates the eval tables if needed, ingests any missing SciFact documents,
 * runs retrieval for every query, and reports standard IR metrics.
 *
 * Re-running this function never re-embeds already-ingested documents.
 */
export async function runEvaluation(
  options: RunEvaluationOptions = {},
): Promise<EvaluationReport> {
  const datasetDir = options.datasetDir ?? DEFAULT_SCIFACT_DIR;
  const split = options.split ?? "test";

  await ensureEvalTables();

  const dataset = await loadScifactDataset({ datasetDir, split });
  logger.info(
    `SciFact ${split}: ${dataset.corpus.length} corpus documents, ${dataset.queries.length} queries with qrels.`,
  );

  const ingestStats = await ingest(dataset.corpus);

  // Standard BEIR-style metrics need up to 100 results. The app's defaults are
  // lower because it only feeds a handful of chunks to the LLM.
  //
  // The app's 0.4 similarity floor is deliberately disabled here: it is tuned
  // for the app's own corpus and drops almost all short SciFact abstracts
  // (Qwen3 scores them around 0.3), which makes recall impossible to measure.
  const retrieveOptions: RetrieveOptions = {
    candidateLimit: 100,
    fusionLimit: 100,
    topK: 100,
    minimumSimilarity: -1,
    ...options.retrieve,
  };

  const queries =
    options.limitQueries === undefined
      ? dataset.queries
      : dataset.queries.slice(0, options.limitQueries);

  const perQuery: QueryEvaluation[] = [];

  for (const [index, query] of queries.entries()) {
    const chunks = await retrieve(query.text, retrieveOptions);
    const rankedDocumentIds = rankDocuments(chunks);
    const metrics = evaluateQuery(query.queryId, dataset.qrels, rankedDocumentIds);

    perQuery.push({
      queryId: query.queryId,
      query: query.text,
      metrics,
      rankedDocumentIds,
    });

    if ((index + 1) % 25 === 0 || index + 1 === queries.length) {
      logger.info(`Evaluated ${index + 1}/${queries.length} queries...`);
    }
  }

  const metrics = aggregateMetrics(perQuery.map((result) => result.metrics));
  const report: EvaluationReport = {
    dataset: "scifact",
    split,
    embeddingModel: getConfig().embeddingModel.MODEL_NAME,
    queryCount: perQuery.length,
    ingest: ingestStats,
    metrics,
    perQuery,
  };

  printReport(report);
  return report;
}

function format(value: number): string {
  return value.toFixed(4);
}

function printReport(report: EvaluationReport): void {
  const { metrics, ingest: ingested } = report;

  console.log("");
  console.log("SciFact evaluation");
  console.log("----------------------------------------");
  console.log(`Embedding model : ${report.embeddingModel}`);
  console.log(
    `Corpus          : ${ingested.documents} new documents, ` +
      `${ingested.chunks} new chunks, ${ingested.skipped} skipped`,
  );
  console.log(`Queries         : ${report.queryCount}`);
  console.log("");
  console.log(`nDCG@10         : ${format(metrics.ndcgAt10)}`);
  console.log(`Recall@10       : ${format(metrics.recallAt10)}`);
  console.log(`Recall@100      : ${format(metrics.recallAt100)}`);
  console.log(`MRR@10          : ${format(metrics.mrrAt10)}`);
  console.log(`MAP@100         : ${format(metrics.mapAt100)}`);
  console.log(`Precision@10    : ${format(metrics.precisionAt10)}`);
  console.log("");
}

async function main(): Promise<void> {
  loadEnv({
    path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
  });
  loadConfig();
  await connectDB();

  try {
    await runEvaluation();
  } finally {
    await getDb().destroy();
  }
}

if (import.meta.main) {
  await main();
}
