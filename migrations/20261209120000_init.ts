import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  const timestamps = (table: Knex.CreateTableBuilder) => {
    table
      .timestamp("created_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
    table
      .timestamp("updated_at", { useTz: true })
      .notNullable()
      .defaultTo(knex.fn.now());
  };

  await knex.raw(`CREATE EXTENSION IF NOT EXISTS vector`);

  await knex.schema
    .createTable("projects", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.string("name").notNullable().unique();
      timestamps(table);
    })
    .createTable("conversations", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.string("title");
      table
        .uuid("project_id")
        .references("id")
        .inTable("projects")
        .onDelete("CASCADE")
        .index();
      timestamps(table);
    })
    .createTable("documents", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.string("name").notNullable().unique();
      table.string("display_name").notNullable();
      table.string("hash").notNullable().unique();
      table.string("mime_type");
      table.string("storage_path").notNullable();
      table
        .uuid("project_id")
        .references("id")
        .inTable("projects")
        .onDelete("CASCADE")
        .index();
      timestamps(table);
    })
    .createTable("document_chunks", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table
        .uuid("document_id")
        .references("id")
        .inTable("documents")
        .onDelete("CASCADE")
        .index();
      table.integer("chunk_index").notNullable();
      table.text("content").notNullable();
      table.specificType("embedding", "VECTOR(1024)").notNullable();
      table.integer("char_start");
      table.integer("char_end");
      table.integer("page_start");
      table.integer("page_end");
      table.jsonb("metadata");
    })
    .createTable("messages", (table) => {
      table.uuid("id").primary().defaultTo(knex.fn.uuid());
      table.text("content").notNullable();
      table
        .uuid("conversation_id")
        .notNullable()
        .references("id")
        .inTable("conversations")
        .onDelete("CASCADE")
        .index();
      table.enum("role", ["assistant", "user"]).notNullable();
      timestamps(table);
    });

  // Add search_vector
  await knex.raw(`
    ALTER TABLE document_chunks
    ADD COLUMN search_vector TSVECTOR
    GENERATED ALWAYS AS (
      to_tsvector('english', content)
    ) STORED;
  `);

  await knex.raw(`
    CREATE INDEX document_chunks_fts_idx
    ON document_chunks
    USING GIN (search_vector);
  `);

  await knex.raw(`
    CREATE INDEX document_chunks_embedding_idx
    ON document_chunks USING hnsw (embedding vector_cosine_ops)
  `);
}
// Dropping the table drops the indexes too
export async function down(knex: Knex): Promise<void> {
  await knex.schema
    .dropTable("messages")
    .dropTable("document_chunks")
    .dropTable("documents")
    .dropTable("conversations")
    .dropTable("projects");

  await knex.raw(`DROP EXTENSION IF EXISTS vector`);
}
