import { getDb } from "../../lib/db";
import type { Message } from "./types";

export const messageRepo = {
  findByConversationId: async (conversationId: string): Promise<Message[]> => {
    const rows = await getDb()("messages")
      .where({ conversation_id: conversationId })
      .orderBy("created_at", "asc");

    return rows.map((res) => ({
      id: res.id,
      content: res.content,
      conversationId: res.conversation_id,
      role: res.role,
      createdAt: res.created_at,
    }));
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
    return {
      id: res.id,
      content: res.content,
      conversationId: res.conversation_id,
      role: res.role,
      createdAt: res.created_at,
    };
  },
};
