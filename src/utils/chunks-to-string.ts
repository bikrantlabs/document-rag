import type { ChunkSearchResult } from "../repository/chunk.repo";
import type { RetrievedContext } from "../shared/types";

export function chunksToContext(chunks: ChunkSearchResult[]) {
  const context: RetrievedContext[] = chunks.map((chunk) => ({
    chunkId: chunk.id,
    documentId: chunk.documentId,
    documentName: chunk.documentName,
    pageStart: chunk.pageStart,
    pageEnd: chunk.pageEnd,
    content: chunk.text,
  }));

  return context;
}
