import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`CREATE EXTENSION IF NOT EXISTS vector`);

  await knex.raw(`
    CREATE TABLE documents (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      hash TEXT NOT NULL UNIQUE,
      mime_type TEXT,
      storage_path TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);

  await knex.raw(`
    CREATE TABLE document_chunks (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      document_id UUID REFERENCES documents(id)
        ON DELETE CASCADE,
      chunk_index INTEGER NOT NULL,
      content TEXT NOT NULL,
      embedding VECTOR(1024) NOT NULL,
      char_start INTEGER,
      char_end INTEGER,
      metadata JSONB
    )
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`DROP TABLE document_chunks`);
  await knex.raw(`DROP TABLE documents`);
  await knex.raw(`DROP EXTENSION IF EXISTS vector`);
}
