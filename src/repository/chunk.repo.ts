import type {
  Chunk,
  ChunkWithEmbedding,
  ChunkWithSimilarity,
} from "../chunking/chunkers/chunking.interface";
import {
  BATCH_CHUNKS_INSERT_SIZE,
  MINIMUM_SIMILARITY_VALUE,
} from "../constants";
import { getDb, type Trx } from "../lib/db";

const toRow = (c: ChunkWithEmbedding, documentId: string) => ({
  document_id: documentId,
  chunk_index: c.index,
  content: c.text,
  embedding: `[${c.embedding.join(",")}]`, // pgvector text format
  char_start: c.charStart,
  page_start: c.pageStart,
  page_end: c.pageEnd,
  char_end: c.charEnd,
  metadata: JSON.stringify(c.metadata ?? {}),
});

export type ChunkSearchResult = Chunk & {
  id: string;
  documentId: string;
  similarity: number;
};

export const chunkRepo = {
  create: async (chunk: ChunkWithEmbedding, documentId: string, trx: Trx) => {
    await trx("document_chunks").insert(toRow(chunk, documentId));
  },
  createMany: async (
    chunks: ChunkWithEmbedding[],
    documentId: string,
    trx: Trx,
  ) => {
    await getDb()
      .batchInsert(
        "document_chunks",
        chunks.map((c) => toRow(c, documentId)),
        BATCH_CHUNKS_INSERT_SIZE,
      )
      .transacting(trx);
  },
  search: async (
    queryEmbedding: number[],
    limit: number,
  ): Promise<ChunkSearchResult[]> => {
    const vec = `[${queryEmbedding.join(",")}]`; // same text format as inserts

    const { rows } = await getDb().raw(
      `SELECT c.id, c.document_id, c.chunk_index, c.content, c.metadata, c.char_start, c.char_end, c.page_start, c.page_end,
              1 - (c.embedding <=> ?::vector) AS similarity
       FROM document_chunks c
       ORDER BY c.embedding <=> ?::vector
       LIMIT ?`,
      [vec, vec, limit],
    );

    // Mutates original
    const filtered = rows.filter(
      (row: any) => row.similarity > MINIMUM_SIMILARITY_VALUE,
    );

    const chunks = filtered.map((row: any) => {
      return {
        id: row.id,
        documentId: row.document_id,
        charEnd: row.char_end,
        charStart: row.char_start,
        index: row.chunk_index,
        similarity: row.similarity,
        pageStart: row.page_start,
        pageEnd: row.page_end,
        text: row.content,
        metadata: row.metadata,
      } as ChunkSearchResult;
    });
    return chunks;
  },
};
