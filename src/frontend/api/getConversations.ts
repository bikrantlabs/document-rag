import type { Conversation } from "@/src/modules/conversations/types";
import type { PaginatedOptions, PaginatedResult } from "@/src/shared/types";

export async function getConversations(
  pagination: PaginatedOptions = {},
): Promise<PaginatedResult<Conversation>> {
  const params = new URLSearchParams();
  if (pagination.limit !== undefined) {
    params.set("limit", String(pagination.limit));
  }
  if (pagination.offset !== undefined) {
    params.set("offset", String(pagination.offset));
  }
  const query = params.toString();

  const res = await fetch(`/api/conversations${query ? `?${query}` : ""}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations (${res.status})`);
  }
  return res.json();
}
