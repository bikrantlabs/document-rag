import type { Message } from "@/src/modules/messages/types";
import type { PaginatedOptions, PaginatedResult } from "@/src/shared/types";

export async function getMessages(
  conversationId: string,
  pagination: PaginatedOptions = {},
): Promise<PaginatedResult<Message>> {
  const params = new URLSearchParams();
  if (pagination.limit !== undefined) {
    params.set("limit", String(pagination.limit));
  }
  if (pagination.offset !== undefined) {
    params.set("offset", String(pagination.offset));
  }
  const query = params.toString();

  const res = await fetch(
    `/api/conversations/${conversationId}/messages${query ? `?${query}` : ""}`,
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch messages (${res.status})`);
  }
  return res.json();
}
