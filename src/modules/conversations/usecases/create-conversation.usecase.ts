import { conversationRepo } from "../conversation.repo";
import type { Conversation } from "../types";

type CreateConversation = {
  title?: string | null;
  projectId?: string | null;
};

export async function createConversationUseCase(data: CreateConversation) {
  const conversation: Conversation = await conversationRepo.create({
    title: data.title ?? null,
    projectId: data.projectId ?? null,
  });
  return conversation;
}
