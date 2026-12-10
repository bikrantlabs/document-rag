import { getEmbeddingProvider } from "../ai/providers";
import { getConfig } from "../config/config";

/** The model name is stored alongside eval documents to detect model changes. */
export function getEmbeddingModelName(): string {
  return getConfig().embeddingModel.MODEL_NAME;
}

/**
 * Embeds a tiny probe string so the eval tables can be created with the exact
 * vector dimension of the currently configured model. This is only called when
 * the eval tables do not exist yet.
 */
export async function probeEmbeddingDimension(): Promise<number> {
  const embedding =
    await getEmbeddingProvider().generateEmbedding("embedding dimension probe");

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error(
      "The embedding provider returned an empty vector while probing the embedding dimension.",
    );
  }

  return embedding.length;
}

/**
 * Runs `fn` over `items` with bounded concurrency. Embedding providers are
 * usually rate limited, so we never fire thousands of requests at once.
 */
export async function mapWithConcurrency<T, R>(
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
