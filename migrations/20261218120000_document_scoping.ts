import type { Knex } from "knex";

// Documents are shared resources: the same content-addressed row can be
// linked to many projects and many conversations. Keep ownership in join
// tables so deleting a project or conversation never deletes a document
// that is still referenced somewhere else.
export async function up(knex: Knex): Promise<void> {
  await knex.schema
    .createTable("project_documents", (table) => {
      table
        .uuid("project_id")
        .notNullable()
        .references("id")
        .inTable("projects")
        .onDelete("CASCADE");
      table
        .uuid("document_id")
        .notNullable()
        .references("id")
        .inTable("documents")
        .onDelete("CASCADE");
      table.primary(["project_id", "document_id"]);
      table.index("document_id");
    })
    .createTable("conversation_documents", (table) => {
      table
        .uuid("conversation_id")
        .notNullable()
        .references("id")
        .inTable("conversations")
        .onDelete("CASCADE");
      table
        .uuid("document_id")
        .notNullable()
        .references("id")
        .inTable("documents")
        .onDelete("CASCADE");
      table.primary(["conversation_id", "document_id"]);
      table.index("document_id");
    });

  // Preserve existing project ownership before removing the old column.
  await knex.raw(`
    INSERT INTO project_documents (project_id, document_id)
    SELECT project_id, id
    FROM documents
    WHERE project_id IS NOT NULL
    ON CONFLICT DO NOTHING
  `);

  await knex.schema.alterTable("documents", (table) => {
    table.dropColumn("project_id");
  });
}

// Rolling back restores the old single-project column with a best-effort
// association (one project per document). Conversation links are dropped.
export async function down(knex: Knex): Promise<void> {
  await knex.schema.alterTable("documents", (table) => {
    table
      .uuid("project_id")
      .references("id")
      .inTable("projects")
      .onDelete("CASCADE")
      .index();
  });

  await knex.raw(`
    UPDATE documents AS d
    SET project_id = pd.project_id
    FROM (
      SELECT DISTINCT ON (document_id) document_id, project_id
      FROM project_documents
      ORDER BY document_id, project_id
    ) AS pd
    WHERE d.id = pd.document_id
  `);

  await knex.schema
    .dropTable("conversation_documents")
    .dropTable("project_documents");
}
