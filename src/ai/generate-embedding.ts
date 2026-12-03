import { getEmbeddingClient, getEmbeddingModel } from "./ai-sdk";

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await getEmbeddingClient().embeddings.create({
    model: getEmbeddingModel(),
    input: text,
  });
  if (!response.data[0]?.embedding) {
    throw new Error("Error calculating embedding for text: " + text);
  }

  return response.data[0]?.embedding;
}
