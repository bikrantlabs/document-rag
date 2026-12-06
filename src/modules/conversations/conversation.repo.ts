import { getDb } from "../../lib/db";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type PaginatedOptions,
  type PaginatedResult,
} from "../../shared/types";
import type { Conversation } from "./types";

type ConversationRow = {
  id: string;
  title: string;
  project_id: string | null;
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
    opts: PaginatedOptions = {},
  ): Promise<PaginatedResult<Conversation>> => {
    const limit = Math.min(
      Math.max(Math.trunc(opts.limit ?? DEFAULT_PAGE_SIZE), 1),
      MAX_PAGE_SIZE,
    );
    const offset = Math.max(Math.trunc(opts.offset ?? 0), 0);
    const db = getDb();

    const [rows, countRow] = await Promise.all([
      db("conversations")
        .select("id", "title", "project_id")
        .orderBy("updated_at", "desc")
        .orderBy("id", "desc")
        .limit(limit)
        .offset(offset),
      db("conversations").count("* as count").first(),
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
  create: async (data: { title: string; projectId: string | null }) => {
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
};
