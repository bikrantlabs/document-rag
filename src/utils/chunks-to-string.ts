import type { ChunkSearchResult } from "../repository/chunk.repo";

export function chunksToString(chunks: ChunkSearchResult[]) {
  const context = JSON.stringify(
    chunks.map((chunk) => ({
      chunkId: chunk.id,
      documentId: chunk.documentId,
      documentName: chunk.documentName,
      pageStart: chunk.pageStart,
      pageEnd: chunk.pageEnd,
      content: chunk.text,
    })),
    null,
    2,
  );
  return context;
}
