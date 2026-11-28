import { MINIMUM_SIMILARITY_VALUE, TOP_N } from "./constants";
import { cosineSimilarity } from "./cosine-similarity";
import type { SentenceWithEmbeddings } from "./sentences";

export function calculateSimilarities(
  sentences: SentenceWithEmbeddings[],
  embedding: number[],
): { id: number; text: string; value: number }[] {
  const similarities: { id: number; text: string; value: number }[] = [];
  sentences.forEach((sentence) => {
    const similarity = cosineSimilarity(sentence.embeddings, embedding);
    if (similarity > MINIMUM_SIMILARITY_VALUE) {
      similarities.push({
        id: sentence.id,
        text: sentence.text,
        value: similarity,
      });
    }
  });

  // Sort and return top N results
  return similarities.sort((a, b) => b.value - a.value).splice(0, TOP_N);
}
