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

/**
 * The `score` represents the relevance by search algorithm.
 * Vector Search = cosine similarity
 * Full text search = PostgreSQL rank.
 * We cannot compare score from different search algorithm. The `Reciprocal Rank Fusion` algorithm will aggregate the ranks.
 */
export type ChunkSearchResult = Chunk & {
  id: string;
  documentId: string;
  documentName: string;
  score: number;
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
  fullTextSearch: async (
    query: string,
    limit: number,
    documentIds: string[],
  ): Promise<ChunkSearchResult[]> => {
    const text = query.trim();
    if (!text) return [];

    const { rows } = await getDb().raw(
      `
    WITH lex AS (
      -- Stemmed, stopword-free, deduped lexemes of the user's question,
      -- e.g. {effici,perform,softwar,test}
      SELECT tsvector_to_array(to_tsvector('english', ?)) AS terms
    ),
    q AS (
      SELECT
        terms,
        CASE
          WHEN cardinality(terms) = 0 THEN NULL
          -- 'simple' because the lexemes are already stemmed
          ELSE to_tsquery(
            'simple',
            (SELECT string_agg(quote_literal(t), ' | ') FROM unnest(terms) AS t)
          )
        END AS query
      FROM lex
    ),
    matched AS (
      SELECT
        c.id, c.document_id, d.display_name AS document_name, c.chunk_index,
        c.content, c.metadata, c.char_start, c.char_end, c.page_start, c.page_end,
        ts_rank_cd(c.search_vector, q.query, 32) AS rank,
        (
          SELECT CAST(COUNT(*) AS int)
          FROM unnest(q.terms) AS t
          WHERE t = ANY (tsvector_to_array(c.search_vector))
        ) AS matched_terms,
        cardinality(q.terms) AS total_terms
      FROM document_chunks c
      JOIN documents d ON d.id = c.document_id
      CROSS JOIN q
      WHERE c.search_vector @@ q.query   -- NULL query (all stopwords) => no rows
        AND c.document_id = ANY(?::uuid[])
    )
    SELECT
      id, document_id, document_name, chunk_index, content, metadata,
      char_start, char_end, page_start, page_end, rank, matched_terms
    FROM matched
    WHERE matched_terms >= LEAST(2, total_terms)
    ORDER BY matched_terms DESC, rank DESC
    LIMIT ?
    `,
      [text, documentIds, limit],
    );

    return rows.map(
      (row: any) =>
        ({
          id: row.id,
          documentId: row.document_id,
          documentName: row.document_name,
          index: row.chunk_index,
          charStart: row.char_start,
          charEnd: row.char_end,
          pageStart: row.page_start,
          pageEnd: row.page_end,
          text: row.content,
          metadata: row.metadata,
          score: row.rank,
        }) as ChunkSearchResult,
    );
  },
  vectorSearch: async (
    queryEmbedding: number[],
    limit: number,
    documentIds: string[],
  ): Promise<ChunkSearchResult[]> => {
    const vec = `[${queryEmbedding.join(",")}]`; // same text format as inserts

    const { rows } = await getDb().raw(
      `SELECT c.id, c.document_id, d.display_name AS document_name, c.chunk_index, c.content, c.metadata, c.char_start, c.char_end, c.page_start, c.page_end,
              1 - (c.embedding <=> ?::vector) AS similarity
       FROM document_chunks c
       JOIN documents d ON d.id = c.document_id
       WHERE c.document_id = ANY(?::uuid[])
       ORDER BY c.embedding <=> ?::vector
       LIMIT ?`,
      [vec, documentIds, vec, limit],
    );

    return rows
      .filter((row: any) => row.similarity > MINIMUM_SIMILARITY_VALUE)
      .map((row: any) => {
        return {
          id: row.id,
          documentId: row.document_id,
          documentName: row.document_name,
          charEnd: row.char_end,
          charStart: row.char_start,
          index: row.chunk_index,
          score: row.similarity,
          pageStart: row.page_start,
          pageEnd: row.page_end,
          text: row.content,
          metadata: row.metadata,
        } as ChunkSearchResult;
      });
  },
};
