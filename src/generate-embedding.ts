import OpenAI from "openai";
const embeddingClient = new OpenAI({
  baseURL: "http://localhost:11234/v1",
  apiKey: "1234",
});
const EMBEDDING_MODEL = "mlx-community/Qwen3-Embedding-0.6B-4bit-DWQ";

export async function generateEmbedding(text: string): Promise<number[]> {
  const response = await embeddingClient.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });
  if (!response.data[0]?.embedding) {
    throw new Error("Error calculating embedding for text: " + text);
  }

  return response.data[0]?.embedding;
}
