import { getChatClient, getChatModel } from "./ai-sdk";
import type { ChunkSearchResult } from "../repository/chunk.repo";
import { RAG_SYSTEM_PROMPT } from "../lib/prompts/rag-prompts";

export async function generateAnswer(
  question: string,
  chunks: ChunkSearchResult[],
) {
  // Convert retrieved chunks into context
  const context = chunks.map((chunk) => ({
    chunkId: chunk.id,
    documentId: chunk.documentId,
    pageStart: chunk.pageStart,
    pageEnd: chunk.pageEnd,
    content: chunk.text,
  }));

  // Send context + question to OpenAI
  const response = await getChatClient().responses.create({
    model: getChatModel(),

    instructions: RAG_SYSTEM_PROMPT,

    input: `
      Retrieved document context:

      ${JSON.stringify(context, null, 2)}

      User question:
      ${question}
    `,
  });

  return {
    answer: response.output_text,

    sources: chunks.map((chunk) => ({
      documentId: chunk.documentId,
      chunkId: chunk.id,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
    })),
  };
}
