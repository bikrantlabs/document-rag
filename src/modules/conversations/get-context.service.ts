import { getEmbeddingProvider } from "@/src/ai/providers";
import { TOP_N } from "@/src/constants";
import { createLogger } from "@/src/lib/logger";
import { chunkRepo } from "@/src/repository/chunk.repo";
import type { RetrievedContext } from "@/src/shared/types";
import { chunksToContext } from "@/src/utils/chunks-to-string";
import { reciprocalRankFusion } from "@/src/utils/reciprocal-rank-fusion";
import { rerank } from "@/src/utils/rerank";
import { full } from "@huggingface/transformers";

const contextLogger = createLogger("context");
export async function getContextService(
  message: string,
  documentIds: string[],
): Promise<RetrievedContext[]> {
  if (documentIds.length === 0) return [];

  const question = `Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: ${message}`;

  const questionEmbedding =
    await getEmbeddingProvider().generateEmbedding(question);

  const [vectorResult, fullTextResult] = await Promise.all([
    chunkRepo.vectorSearch(questionEmbedding, TOP_N, documentIds),
    chunkRepo.fullTextSearch(message, TOP_N, documentIds),
  ]);

  const candidates = reciprocalRankFusion([vectorResult, fullTextResult], {
    limit: 20,
  });
  const context = chunksToContext(candidates).slice(0, 5);

  const best = await rerank(message, chunksToContext(candidates));

  contextLogger.info({ context }, "rrf-result");

  return context;
}
