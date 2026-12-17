import type { Knex } from "knex";

// A message cites chunks from the library. Each row links one message to one
// retrieved chunk, keeping the citation label ("S1", "S2", ...) the model used.
export async function up(knex: Knex): Promise<void> {
  await knex.schema.createTable("message_sources", (table) => {
    table
      .uuid("message_id")
      .notNullable()
      .references("id")
      .inTable("messages")
      .onDelete("CASCADE");
    table
      .uuid("chunk_id")
      .notNullable()
      .references("id")
      .inTable("document_chunks")
      .onDelete("CASCADE");
    table.string("ref").notNullable();
    table.integer("position").notNullable();

    table.primary(["message_id", "ref"]);
    table.index("chunk_id");
  });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.dropTable("message_sources");
}
