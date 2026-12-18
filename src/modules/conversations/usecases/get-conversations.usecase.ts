import { conversationRepo, type ConversationReadOptions } from "../conversation.repo";

export function getConversationsUseCase(opts?: ConversationReadOptions) {
  return conversationRepo.read(opts);
}
