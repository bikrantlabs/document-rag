import { getDb, type Trx } from "../../lib/db";
import type { Conversation } from "./types";

export const conversationRepo = {
  findById: async (id: string): Promise<Conversation | null> => {
    const res = await getDb()("conversations").where({ id }).first();
    if (!res) return null;
    return {
      id: res.id,
      title: res.title,
      projectId: res.project_id,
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
    return {
      title: res.title,
      id: res.id,
      projectId: res.project_id,
    };
  },
};
