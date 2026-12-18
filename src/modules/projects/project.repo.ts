import { getDb, type Trx } from "../../lib/db";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type PaginatedOptions,
  type PaginatedResult,
} from "../../shared/types";
import type { Project } from "./types";

type ProjectRow = {
  id: string;
  name: string;
  created_at: Date;
  updated_at: Date;
};

const toProject = (row: ProjectRow): Project => ({
  id: row.id,
  name: row.name,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const projectRepo = {
  list: async (
    opts: PaginatedOptions = {},
  ): Promise<PaginatedResult<Project>> => {
    const limit = Math.min(
      Math.max(Math.trunc(opts.limit ?? DEFAULT_PAGE_SIZE), 1),
      MAX_PAGE_SIZE,
    );
    const offset = Math.max(Math.trunc(opts.offset ?? 0), 0);
    const db = getDb();

    const [rows, countRow] = await Promise.all([
      db("projects")
        .select("id", "name", "created_at", "updated_at")
        .orderBy("updated_at", "desc")
        .orderBy("id", "desc")
        .limit(limit)
        .offset(offset),
      db("projects").count("* as count").first(),
    ]);

    const total = Number(countRow?.count ?? 0);
    return {
      items: (rows as ProjectRow[]).map(toProject),
      total,
      limit,
      offset,
      hasMore: offset + rows.length < total,
    };
  },
  findById: async (id: string): Promise<Project | null> => {
    const row = await getDb()<ProjectRow>("projects").where({ id }).first();
    return row ? toProject(row) : null;
  },
  create: async (data: { name: string }): Promise<Project> => {
    const [row] = await getDb()("projects")
      .insert({ name: data.name })
      .returning("*");
    if (!row) {
      throw new Error("Failed to create project. No rows returned!");
    }
    return toProject(row as ProjectRow);
  },
  update: async (
    id: string,
    data: { name: string },
  ): Promise<Project | null> => {
    const [row] = await getDb()("projects")
      .where({ id })
      .update({ name: data.name, updated_at: getDb().fn.now() })
      .returning("*");
    return row ? toProject(row as ProjectRow) : null;
  },
  findDocumentIdsForDeletion: async (
    projectId: string,
    trx: Trx,
  ): Promise<string[]> => {
    const result = await trx.raw(
      `
      SELECT document_id FROM project_documents WHERE project_id = ?
      UNION
      SELECT cd.document_id
      FROM conversation_documents AS cd
      JOIN conversations AS c ON c.id = cd.conversation_id
      WHERE c.project_id = ?
      `,
      [projectId, projectId],
    );
    return result.rows.map(
      (row: { document_id: string }) => row.document_id,
    );
  },
  delete: async (id: string, trx: Trx): Promise<boolean> => {
    const count = await trx("projects").where({ id }).delete();
    return count > 0;
  },
};
