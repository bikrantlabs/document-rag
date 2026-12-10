import type { ChunkWithEmbedding } from "../chunking/chunkers/chunking.interface";
import { BATCH_CHUNKS_INSERT_SIZE, MINIMUM_SIMILARITY_VALUE } from "../constants";
import { getDb, type Trx } from "../lib/db";
import type { ChunkSearchResult } from "../repository/chunk.repo";
import { EVAL_CHUNKS_TABLE, EVAL_DOCUMENTS_TABLE } from "./eval-schema";

export type EvalDocumentInput = {
  corpusId: string;
  title: string | null;
  content: string;
  embeddingModel: string;
};

const toChunkRow = (chunk: ChunkWithEmbedding, documentId: string) => ({
  document_id: documentId,
  chunk_index: chunk.index,
  content: chunk.text,
  embedding: `[${chunk.embedding.join(",")}]`,
  char_start: chunk.charStart,
  char_end: chunk.charEnd,
  page_start: chunk.pageStart ?? null,
  page_end: chunk.pageEnd ?? null,
  metadata: JSON.stringify(chunk.metadata ?? {}),
});

/**
 * Data access for the isolated evaluation corpus. The search functions below
 * intentionally duplicate the application's SQL (instead of generalising
 * `chunk.repo.ts`) so the app tables and their shape remain untouched.
 */
export const evalRepo = {
  findExistingCorpusIds: async (): Promise<Set<string>> => {
    const rows = await getDb()(EVAL_DOCUMENTS_TABLE).select("corpus_id");
    return new Set(rows.map((row: { corpus_id: string }) => row.corpus_id));
  },

  findEmbeddingModels: async (): Promise<string[]> => {
    const rows = await getDb()(EVAL_DOCUMENTS_TABLE).distinct(
      "embedding_model",
    );

    return rows.map((row: { embedding_model: string }) => row.embedding_model);
  },

  insertDocument: async (
    document: EvalDocumentInput,
    chunks: ChunkWithEmbedding[],
    trx: Trx,
  ): Promise<void> => {
    const [row] = await trx(EVAL_DOCUMENTS_TABLE)
      .insert({
        corpus_id: document.corpusId,
        title: document.title,
        content: document.content,
        embedding_model: document.embeddingModel,
      })
      .returning<{ id: string }[]>(["id"]);

    if (!row) {
      throw new Error(
        `Failed to insert eval document ${document.corpusId}: no row returned.`,
      );
    }

    if (chunks.length === 0) return;

    await trx.batchInsert(
      EVAL_CHUNKS_TABLE,
      chunks.map((chunk) => toChunkRow(chunk, row.id)),
      BATCH_CHUNKS_INSERT_SIZE,
    );
  },

  /**
   * Same full-text ranking strategy as `chunkRepo.fullTextSearch`, but over
   * `eval_chunks` / `eval_documents`.
   */
  fullTextSearch: async (
    query: string,
    limit: number,
  ): Promise<ChunkSearchResult[]> => {
    const text = query.trim();
    if (!text) return [];

    const { rows } = await getDb().raw(
      `
    WITH lex AS (
      SELECT tsvector_to_array(to_tsvector('english', ?)) AS terms
    ),
    q AS (
      SELECT
        terms,
        CASE
          WHEN cardinality(terms) = 0 THEN NULL
          ELSE to_tsquery(
            'simple',
            (SELECT string_agg(quote_literal(t), ' | ') FROM unnest(terms) AS t)
          )
        END AS query
      FROM lex
    ),
    matched AS (
      SELECT
        c.id, c.document_id, d.corpus_id,
        COALESCE(NULLIF(d.title, ''), d.corpus_id) AS document_name,
        c.chunk_index, c.content, c.metadata,
        c.char_start, c.char_end, c.page_start, c.page_end,
        ts_rank_cd(c.search_vector, q.query, 32) AS rank,
        (
          SELECT CAST(COUNT(*) AS int)
          FROM unnest(q.terms) AS t
          WHERE t = ANY (tsvector_to_array(c.search_vector))
        ) AS matched_terms,
        cardinality(q.terms) AS total_terms
      FROM ${EVAL_CHUNKS_TABLE} c
      JOIN ${EVAL_DOCUMENTS_TABLE} d ON d.id = c.document_id
      CROSS JOIN q
      WHERE c.search_vector @@ q.query
    )
    SELECT
      id, document_id, corpus_id, document_name, chunk_index, content, metadata,
      char_start, char_end, page_start, page_end, rank, matched_terms
    FROM matched
    WHERE matched_terms >= LEAST(2, total_terms)
    ORDER BY matched_terms DESC, rank DESC
    LIMIT ?
    `,
      [text, limit],
    );

    return rows.map(
      (row: any) =>
        ({
          id: row.id,
          // Evaluation qrels reference SciFact corpus ids, not internal UUIDs.
          documentId: row.corpus_id,
          documentName: row.document_name,
          index: row.chunk_index,
          charStart: row.char_start,
          charEnd: row.char_end,
          pageStart: row.page_start ?? undefined,
          pageEnd: row.page_end ?? undefined,
          text: row.content,
          metadata: row.metadata ?? {},
          score: row.rank,
        }) as ChunkSearchResult,
    );
  },

  /** Same cosine similarity search as `chunkRepo.vectorSearch`, over eval tables. */
  vectorSearch: async (
    queryEmbedding: number[],
    limit: number,
    minimumSimilarity = MINIMUM_SIMILARITY_VALUE,
  ): Promise<ChunkSearchResult[]> => {
    const vec = `[${queryEmbedding.join(",")}]`;

    const { rows } = await getDb().raw(
      `SELECT c.id, c.document_id, d.corpus_id,
              COALESCE(NULLIF(d.title, ''), d.corpus_id) AS document_name,
              c.chunk_index, c.content, c.metadata,
              c.char_start, c.char_end, c.page_start, c.page_end,
              1 - (c.embedding <=> ?::vector) AS similarity
       FROM ${EVAL_CHUNKS_TABLE} c
       JOIN ${EVAL_DOCUMENTS_TABLE} d ON d.id = c.document_id
       ORDER BY c.embedding <=> ?::vector
       LIMIT ?`,
      [vec, vec, limit],
    );

    return rows
      .filter((row: any) => row.similarity > minimumSimilarity)
      .map(
        (row: any) =>
          ({
            id: row.id,
            // Evaluation qrels reference SciFact corpus ids, not internal UUIDs.
            documentId: row.corpus_id,
            documentName: row.document_name,
            charEnd: row.char_end,
            charStart: row.char_start,
            index: row.chunk_index,
            score: row.similarity,
            pageStart: row.page_start ?? undefined,
            pageEnd: row.page_end ?? undefined,
            text: row.content,
            metadata: row.metadata ?? {},
          }) as ChunkSearchResult,
      );
  },
};
