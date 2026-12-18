import { getDb, type Trx } from "../../lib/db";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type PaginatedOptions,
  type PaginatedResult,
} from "../../shared/types";
import type { Conversation } from "./types";

type ConversationRow = {
  id: string;
  title: string | null;
  project_id: string | null;
};

export type ConversationReadOptions = PaginatedOptions & {
  projectId?: string;
  /** Only conversations that are not attached to a project. */
  standalone?: boolean;
};

const toConversation = (row: ConversationRow): Conversation => ({
  id: row.id,
  title: row.title,
  projectId: row.project_id,
});

export const conversationRepo = {
  findById: async (id: string): Promise<Conversation | null> => {
    const res = await getDb()("conversations").where({ id }).first();
    if (!res) return null;
    return toConversation(res as ConversationRow);
  },
  read: async (
    opts: ConversationReadOptions = {},
  ): Promise<PaginatedResult<Conversation>> => {
    const limit = Math.min(
      Math.max(Math.trunc(opts.limit ?? DEFAULT_PAGE_SIZE), 1),
      MAX_PAGE_SIZE,
    );
    const offset = Math.max(Math.trunc(opts.offset ?? 0), 0);
    const db = getDb();

    const filtered = () => {
      const query = db("conversations");
      if (opts.projectId) return query.where({ project_id: opts.projectId });
      if (opts.standalone) return query.whereNull("project_id");
      return query;
    };

    const [rows, countRow] = await Promise.all([
      filtered()
        .select("id", "title", "project_id")
        .orderBy("updated_at", "desc")
        .orderBy("id", "desc")
        .limit(limit)
        .offset(offset),
      filtered().count("* as count").first(),
    ]);

    const total = Number(countRow?.count ?? 0);
    return {
      items: (rows as ConversationRow[]).map(toConversation),
      total,
      limit,
      offset,
      hasMore: offset + rows.length < total,
    };
  },
  create: async (data: { title: string | null; projectId: string | null }) => {
    const [res] = await getDb()("conversations")
      .insert({
        title: data.title,
        project_id: data.projectId,
      })
      .returning("*");
    if (!res) {
      throw new Error("Failed to create conversation. No rows returned!");
    }
    return toConversation(res as ConversationRow);
  },
  updateTitle: async (
    id: string,
    title: string,
  ): Promise<Conversation | null> => {
    const [res] = await getDb()("conversations")
      .where({ id })
      .update({ title, updated_at: getDb().fn.now() })
      .returning("*");
    return res ? toConversation(res as ConversationRow) : null;
  },
  findDocumentIdsForDeletion: async (
    conversationId: string,
    trx: Trx,
  ): Promise<string[]> => {
    const rows = await trx("conversation_documents")
      .select("document_id")
      .where({ conversation_id: conversationId });
    return rows.map((row: { document_id: string }) => row.document_id);
  },
  delete: async (id: string, trx: Trx): Promise<boolean> => {
    const count = await trx("conversations").where({ id }).delete();
    return count > 0;
  },
};
