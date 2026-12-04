import { conversationRepo } from "../conversation.repo";
import type { Conversation } from "../types";

type CreateConversation = {
  title: string;
  projectId?: string | null;
};

export async function createConversationUseCase(data: CreateConversation) {
  const conversation: Conversation = await conversationRepo.create({
    title: data.title,
    projectId: data.projectId ?? null,
  });
  return conversation;
}
