import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE document_chunks
      ADD COLUMN page_start INTEGER,
      ADD COLUMN page_end INTEGER
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    ALTER TABLE document_chunks
      DROP COLUMN page_start,
      DROP COLUMN page_end
  `);
}
