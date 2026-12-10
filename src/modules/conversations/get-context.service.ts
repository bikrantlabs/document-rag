import { getEmbeddingProvider } from "@/src/ai/providers";
import { TOP_N } from "@/src/constants";
import { chunkRepo } from "@/src/repository/chunk.repo";
import type { RetrievedContext } from "@/src/shared/types";
import { chunksToContext } from "@/src/utils/chunks-to-string";
import { reciprocalRankFusion } from "@/src/utils/reciprocal-rank-fusion";
import { rerank } from "@/src/utils/rerank";

export async function getContextService(message: string): Promise<RetrievedContext[]> {

  const question = `Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: ${message}`;

  const questionEmbedding =
    await getEmbeddingProvider().generateEmbedding(question);

  const [vectorResult, fullTextResult] = await Promise.all([
    chunkRepo.vectorSearch(questionEmbedding, TOP_N),
    chunkRepo.fullTextSearch(message, TOP_N),
  ]);

  const candidates = reciprocalRankFusion([vectorResult, fullTextResult], {
    limit: 20,
  });

  const best = await rerank(message, chunksToContext(candidates))

  return best;
}

