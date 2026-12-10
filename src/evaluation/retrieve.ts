import { getEmbeddingProvider } from "../ai/providers";
import { MINIMUM_SIMILARITY_VALUE, TOP_N } from "../constants";
import type { RetrievedContext } from "../shared/types";
import { chunksToContext } from "../utils/chunks-to-string";
import { reciprocalRankFusion } from "../utils/reciprocal-rank-fusion";
import { rerank } from "../utils/rerank";
import { evalRepo } from "./eval-repo";

export type RetrieveOptions = {
  /** Number of candidates fetched from each search arm. Defaults to TOP_N. */
  candidateLimit?: number;
  /** Number of chunks kept after reciprocal rank fusion. Defaults to 20. */
  fusionLimit?: number;
  /** Final number of chunks returned. Defaults to 10. */
  topK?: number;
  /** Set to false to inspect fusion without the cross-encoder reranker. */
  useRerank?: boolean;
  /** Mirrors the app's similarity floor by default. Use a lower value for pure recall. */
  minimumSimilarity?: number;
};

/**
 * Retrieval for the evaluation corpus.
 *
 * It uses its own vector/full-text SQL over `eval_chunks`, then reuses the
 * application's RRF and reranker unchanged. The returned shape is the same
 * `RetrievedContext` the app consumes.
 */
export async function retrieve(
  query: string,
  options: RetrieveOptions = {},
): Promise<RetrievedContext[]> {
  const {
    candidateLimit = TOP_N,
    fusionLimit = 20,
    topK = 10,
    useRerank = true,
    minimumSimilarity = MINIMUM_SIMILARITY_VALUE,
  } = options;

  const TASK = "Given a web search query, retrieve relevant passages that answer the query";

  const queryEmbedding =
    await getEmbeddingProvider().generateEmbedding(`Instruct: ${TASK}\nQuery:${query}`);

  const [vectorResults, fullTextResults] = await Promise.all([
    evalRepo.vectorSearch(queryEmbedding, candidateLimit, minimumSimilarity),
    evalRepo.fullTextSearch(query, candidateLimit),
  ]);

  const fused = reciprocalRankFusion([vectorResults, fullTextResults], {
    limit: fusionLimit,
  });

  const contexts = chunksToContext(fused);

  if (!useRerank) {
    return contexts.slice(0, topK);
  }

  return rerank(query, contexts, topK);
}
