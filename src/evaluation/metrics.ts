import type { RetrievedContext } from "../shared/types";
import type { Qrels } from "./dataset";

export type QueryMetrics = {
  ndcgAt10: number;
  recallAt10: number;
  recallAt100: number;
  mrrAt10: number;
  mapAt100: number;
  precisionAt10: number;
};

export type AggregateMetrics = QueryMetrics & {
  queryCount: number;
};

export type QueryEvaluation = {
  queryId: string;
  query: string;
  metrics: QueryMetrics;
  rankedDocumentIds: string[];
};

const METRIC_KEYS = [
  "ndcgAt10",
  "recallAt10",
  "recallAt100",
  "mrrAt10",
  "mapAt100",
  "precisionAt10",
] as const satisfies ReadonlyArray<keyof QueryMetrics>;

function zeroMetrics(): QueryMetrics {
  return {
    ndcgAt10: 0,
    recallAt10: 0,
    recallAt100: 0,
    mrrAt10: 0,
    mapAt100: 0,
    precisionAt10: 0,
  };
}

function dcg(gains: number[], k: number): number {
  let total = 0;

  for (let i = 0; i < Math.min(k, gains.length); i++) {
    total += gains[i]! / Math.log2(i + 2);
  }

  return total;
}

/**
 * Collapses chunk-level results to a document ranking. SciFact qrels are
 * document-level, so the first (best) chunk position for a document wins.
 */
export function rankDocuments(chunks: RetrievedContext[]): string[] {
  const seen = new Set<string>();
  const ranked: string[] = [];

  for (const chunk of chunks) {
    if (seen.has(chunk.documentId)) continue;
    seen.add(chunk.documentId);
    ranked.push(chunk.documentId);
  }

  return ranked;
}

export function evaluateQuery(
  queryId: string,
  qrels: Qrels,
  rankedDocumentIds: string[],
): QueryMetrics {
  const relevant = qrels.get(queryId);

  if (!relevant || relevant.size === 0) {
    return zeroMetrics();
  }

  const totalRelevant = relevant.size;
  const relevantGains = [...relevant.values()]
    .filter((gain) => gain > 0)
    .sort((a, b) => b - a);

  const isRelevant = (documentId: string): boolean =>
    (relevant.get(documentId) ?? 0) > 0;

  const hitsAt = (k: number): number =>
    rankedDocumentIds
      .slice(0, k)
      .reduce((hits, documentId) => hits + (isRelevant(documentId) ? 1 : 0), 0);

  const top10Gains = rankedDocumentIds
    .slice(0, 10)
    .map((documentId) => relevant.get(documentId) ?? 0);
  const idealGains = relevantGains.slice(0, 10);
  const idealDcg = dcg(idealGains, 10);

  let reciprocalRank = 0;
  for (let i = 0; i < Math.min(10, rankedDocumentIds.length); i++) {
    if (isRelevant(rankedDocumentIds[i]!)) {
      reciprocalRank = 1 / (i + 1);
      break;
    }
  }

  let hits = 0;
  let precisionSum = 0;
  for (let i = 0; i < Math.min(100, rankedDocumentIds.length); i++) {
    if (isRelevant(rankedDocumentIds[i]!)) {
      hits++;
      precisionSum += hits / (i + 1);
    }
  }

  return {
    ndcgAt10: idealDcg > 0 ? dcg(top10Gains, 10) / idealDcg : 0,
    recallAt10: hitsAt(10) / totalRelevant,
    recallAt100: hitsAt(100) / totalRelevant,
    mrrAt10: reciprocalRank,
    mapAt100: precisionSum / totalRelevant,
    precisionAt10: hitsAt(10) / 10,
  };
}

export function aggregateMetrics(
  perQuery: QueryMetrics[],
): AggregateMetrics {
  const queryCount = perQuery.length;

  if (queryCount === 0) {
    return { ...zeroMetrics(), queryCount };
  }

  const average = (key: (typeof METRIC_KEYS)[number]): number =>
    perQuery.reduce((sum, metrics) => sum + metrics[key], 0) / queryCount;

  return {
    queryCount,
    ndcgAt10: average("ndcgAt10"),
    recallAt10: average("recallAt10"),
    recallAt100: average("recallAt100"),
    mrrAt10: average("mrrAt10"),
    mapAt100: average("mapAt100"),
    precisionAt10: average("precisionAt10"),
  };
}
