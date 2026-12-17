import { getDb, withTransaction } from "../../lib/db";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  type PaginatedOptions,
  type PaginatedResult,
  type Source,
} from "../../shared/types";
import type { Message } from "./types";

type MessageRow = {
  id: string;
  content: string;
  conversation_id: string;
  role: Message["role"];
  created_at: Date;
};

type SourceRow = {
  messageId: string;
  ref: string;
  chunkId: string;
  documentId: string;
  documentName: string;
  pageStart: number | null;
  pageEnd: number | null;
  content: string;
};

const toMessage = (row: MessageRow): Message => ({
  id: row.id,
  content: row.content,
  conversationId: row.conversation_id,
  role: row.role,
  createdAt: row.created_at,
  sources: [],
});

// Fetches all sources for a page of messages in one query, keyed by message id.
const findSourcesByMessageId = async (
  messageIds: string[],
): Promise<Map<string, Source[]>> => {
  const sourcesByMessageId = new Map<string, Source[]>();
  if (messageIds.length === 0) return sourcesByMessageId;

  const rows = await getDb()("message_sources as ms")
    .join("document_chunks as dc", "dc.id", "ms.chunk_id")
    .join("documents as d", "d.id", "dc.document_id")
    .whereIn("ms.message_id", messageIds)
    .orderBy("ms.position", "asc")
    .select({
      messageId: "ms.message_id",
      ref: "ms.ref",
      chunkId: "dc.id",
      documentId: "d.id",
      documentName: "d.display_name",
      pageStart: "dc.page_start",
      pageEnd: "dc.page_end",
      content: "dc.content",
    });

  for (const row of rows as SourceRow[]) {
    const source: Source = {
      ref: row.ref,
      chunkId: row.chunkId,
      documentId: row.documentId,
      documentName: row.documentName,
      pageStart: row.pageStart ?? undefined,
      pageEnd: row.pageEnd ?? undefined,
      content: row.content,
    };
    const existing = sourcesByMessageId.get(row.messageId);
    if (existing) {
      existing.push(source);
    } else {
      sourcesByMessageId.set(row.messageId, [source]);
    }
  }

  return sourcesByMessageId;
};

const attachSources = async (messages: Message[]): Promise<Message[]> => {
  const sourcesByMessageId = await findSourcesByMessageId(
    messages.map((message) => message.id),
  );
  return messages.map((message) => ({
    ...message,
    sources: sourcesByMessageId.get(message.id) ?? [],
  }));
};

export const messageRepo = {
  findByConversationId: async (conversationId: string): Promise<Message[]> => {
    const rows = await getDb()("messages")
      .where({ conversation_id: conversationId })
      .orderBy("created_at", "asc");

    return attachSources((rows as MessageRow[]).map(toMessage));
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
    const messages = await attachSources((rows as MessageRow[]).map(toMessage));

    return {
      items: messages,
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
    sources?: Source[];
  }): Promise<Message> => {
    const sources = data.sources ?? [];

    return withTransaction(async (trx) => {
      const [res] = await trx("messages")
        .insert({
          content: data.content,
          conversation_id: data.conversationId,
          role: data.role,
        })
        .returning("*");
      if (!res) {
        throw new Error("Failed to create message. No rows returned!");
      }

      const message = toMessage(res as MessageRow);

      if (sources.length > 0) {
        await trx("message_sources").insert(
          sources.map((source, index) => ({
            message_id: message.id,
            chunk_id: source.chunkId,
            ref: source.ref,
            position: index,
          })),
        );
      }

      return { ...message, sources };
    });
  },
};
