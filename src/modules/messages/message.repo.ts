import { getDb } from "../../lib/db";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type PaginatedOptions,
  type PaginatedResult,
} from "../../shared/types";
import type { Message } from "./types";

type MessageRow = {
  id: string;
  content: string;
  conversation_id: string;
  role: Message["role"];
  created_at: Date;
};

const toMessage = (row: MessageRow): Message => ({
  id: row.id,
  content: row.content,
  conversationId: row.conversation_id,
  role: row.role,
  createdAt: row.created_at,
});

export const messageRepo = {
  findByConversationId: async (conversationId: string): Promise<Message[]> => {
    const rows = await getDb()("messages")
      .where({ conversation_id: conversationId })
      .orderBy("created_at", "asc");

    return (rows as MessageRow[]).map(toMessage);
  },
  read: async (
    conversationId: string,
    opts: PaginatedOptions = {},
  ): Promise<PaginatedResult<Message>> => {
    const limit = Math.min(
      Math.max(Math.trunc(opts.limit ?? DEFAULT_PAGE_SIZE), 1),
      MAX_PAGE_SIZE,
    );
    const offset = Math.max(Math.trunc(opts.offset ?? 0), 0);
    const db = getDb();

    const [rows, countRow] = await Promise.all([
      db("messages")
        .where({ conversation_id: conversationId })
        .select("id", "content", "conversation_id", "role", "created_at")
        .orderBy("created_at", "asc")
        .orderBy("id", "asc") // stable tiebreaker
        .limit(limit)
        .offset(offset),
      db("messages")
        .where({ conversation_id: conversationId })
        .count("* as count")
        .first(),
    ]);

    const total = Number(countRow?.count ?? 0);
    return {
      items: (rows as MessageRow[]).map(toMessage),
      total,
      limit,
      offset,
      hasMore: offset + rows.length < total,
    };
  },
  create: async (data: {
    content: string;
    conversationId: string;
    role: "assistant" | "user";
  }): Promise<Message> => {
    const [res] = await getDb()("messages")
      .insert({
        content: data.content,
        conversation_id: data.conversationId,
        role: data.role,
      })
      .returning("*");
    if (!res) {
      throw new Error("Failed to create message. No rows returned!");
    }
    return toMessage(res as MessageRow);
  },
};
