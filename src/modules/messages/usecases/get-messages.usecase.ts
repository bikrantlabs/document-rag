import type { PaginatedOptions } from "@/src/shared/types";
import { messageRepo } from "../message.repo";

export function getMessagesUseCase(
  conversationId: string,
  opts?: PaginatedOptions,
) {
  return messageRepo.read(conversationId, opts);
}
