import type { Knex } from "knex";

export async function up(knex: Knex) {
  await knex.raw(`
    CREATE INDEX document_chunks_embedding_idx
    ON document_chunks USING hnsw (embedding vector_cosine_ops)
  `);
}

export async function down(knex: Knex) {
  await knex.raw(`DROP INDEX document_chunks_embedding_idx`);
}
