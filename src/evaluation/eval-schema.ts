import { getDb } from "../lib/db";
import { probeEmbeddingDimension } from "./embedding";

export const EVAL_DOCUMENTS_TABLE = "eval_documents";
export const EVAL_CHUNKS_TABLE = "eval_chunks";

/**
 * Fallback used only if a caller creates the schema without probing the active
 * embedding model. The reset script probes the real dimension.
 */
export const DEFAULT_EMBEDDING_DIMENSION = 1024;

function assertDimension(dimension: number): void {
  if (!Number.isInteger(dimension) || dimension <= 0) {
    throw new Error(`Invalid embedding dimension: ${dimension}`);
  }
}

export async function evalTablesExist(): Promise<boolean> {
  const db = getDb();
  const [documents, chunks] = await Promise.all([
    db.schema.hasTable(EVAL_DOCUMENTS_TABLE),
    db.schema.hasTable(EVAL_CHUNKS_TABLE),
  ]);

  return documents && chunks;
}

/**
 * Creates the isolated evaluation tables. They intentionally do not reference
 * the application's `documents` / `document_chunks` tables.
 *
 * The `search_vector` column mirrors `document_chunks` so the evaluation can
 * run the same full-text ranking logic against its own corpus.
 */
export async function createEvalTables(
  options: { dimension?: number; recreate?: boolean } = {},
): Promise<void> {
  const dimension = options.dimension ?? DEFAULT_EMBEDDING_DIMENSION;
  assertDimension(dimension);

  const db = getDb();

  if (options.recreate) {
    await dropEvalTables();
  }

  await db.raw(`CREATE EXTENSION IF NOT EXISTS vector`);

  await db.raw(`
    CREATE TABLE IF NOT EXISTS ${EVAL_DOCUMENTS_TABLE} (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      corpus_id text NOT NULL UNIQUE,
      title text,
      content text NOT NULL,
      embedding_model text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    )
  `);

  await db.raw(`
    CREATE TABLE IF NOT EXISTS ${EVAL_CHUNKS_TABLE} (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      document_id uuid NOT NULL REFERENCES ${EVAL_DOCUMENTS_TABLE}(id) ON DELETE CASCADE,
      chunk_index integer NOT NULL,
      content text NOT NULL,
      embedding vector(${dimension}) NOT NULL,
      char_start integer,
      char_end integer,
      page_start integer,
      page_end integer,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (document_id, chunk_index)
    )
  `);

  await db.raw(`
    ALTER TABLE ${EVAL_CHUNKS_TABLE}
    ADD COLUMN IF NOT EXISTS search_vector tsvector
    GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
  `);

  await db.raw(`
    CREATE INDEX IF NOT EXISTS eval_chunks_document_id_idx
    ON ${EVAL_CHUNKS_TABLE} (document_id)
  `);

  await db.raw(`
    CREATE INDEX IF NOT EXISTS eval_chunks_fts_idx
    ON ${EVAL_CHUNKS_TABLE} USING GIN (search_vector)
  `);

  await db.raw(`
    CREATE INDEX IF NOT EXISTS eval_chunks_embedding_idx
    ON ${EVAL_CHUNKS_TABLE} USING hnsw (embedding vector_cosine_ops)
  `);
}

export async function dropEvalTables(): Promise<void> {
  const db = getDb();
  await db.raw(`DROP TABLE IF EXISTS ${EVAL_CHUNKS_TABLE} CASCADE`);
  await db.raw(`DROP TABLE IF EXISTS ${EVAL_DOCUMENTS_TABLE} CASCADE`);
}

/**
 * Creates the eval tables when they are missing. The vector dimension is taken
 * from the active embedding model, so a model change only requires running the
 * reset script rather than editing a migration.
 */
export async function ensureEvalTables(): Promise<void> {
  const db = getDb();
  const [documents, chunks] = await Promise.all([
    db.schema.hasTable(EVAL_DOCUMENTS_TABLE),
    db.schema.hasTable(EVAL_CHUNKS_TABLE),
  ]);

  if (documents && chunks) return;

  // A half-created pair would otherwise keep an incompatible vector dimension.
  if (documents || chunks) {
    await dropEvalTables();
  }

  const dimension = await probeEmbeddingDimension();
  await createEvalTables({ dimension });
}
