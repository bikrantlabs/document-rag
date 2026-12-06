import type { PaginatedOptions } from "@/src/shared/types";
import { conversationRepo } from "../conversation.repo";

export function getConversationsUseCase(opts?: PaginatedOptions) {
  return conversationRepo.read(opts);
}
