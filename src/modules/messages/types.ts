import type { Source } from "@/src/shared/types";

export type Message = {
  id: string;
  content: string;
  conversationId: string;
  role: "user" | "assistant";
  createdAt: Date;
  sources: Source[];
};
