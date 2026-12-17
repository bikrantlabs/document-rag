import type { Source } from "@/src/shared/types";
import { messageRepo } from "../../messages/message.repo";
import type { Message } from "../../messages/types";

type CreateMessage = {
  content: string;
  conversationId: string;
  role: "user" | "assistant";
  sources?: Source[];
};

export async function createMessageUseCase(data: CreateMessage) {
  const message: Message = await messageRepo.create({
    content: data.content,
    conversationId: data.conversationId,
    role: data.role,
    sources: data.sources,
  });
  return message;
}
