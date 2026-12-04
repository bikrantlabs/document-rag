import type { Knex } from "knex";

export async function up(knex: Knex): Promise<void> {
  const timestamps = (table: Knex.CreateTableBuilder) => {
    table
      .datetime("created_at", { precision: 6 })
      .notNullable()
      .defaultTo(knex.fn.now(6));
    table
      .datetime("updated_at", { precision: 6 })
      .notNullable()
      .defaultTo(knex.fn.now(6));
  };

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
    })
    .alterTable("documents", (table) => {
      table
        .uuid("project_id")
        .references("id")
        .inTable("projects")
        .onDelete("CASCADE")
        .index();
      table.index("project_id");
    });
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema
    .alterTable("documents", (table) => {
      table.dropForeign(["project_id"]);
      table.dropColumn("project_id");
      table.dropIndex("project_id");
    })
    .dropTable("messages")
    .dropTable("conversations")
    .dropTable("projects");
}
