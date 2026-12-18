import type { Conversation } from "@/src/modules/conversations/types";
import type { PaginatedOptions, PaginatedResult } from "@/src/shared/types";

export type GetConversationsOptions = PaginatedOptions & {
  projectId?: string | null;
  /** Only return conversations that are not inside a project. */
  standalone?: boolean;
};

export async function getConversations(
  options: GetConversationsOptions = {},
): Promise<PaginatedResult<Conversation>> {
  const params = new URLSearchParams();
  if (options.limit !== undefined) {
    params.set("limit", String(options.limit));
  }
  if (options.offset !== undefined) {
    params.set("offset", String(options.offset));
  }
  if (options.projectId) {
    params.set("projectId", options.projectId);
  }
  if (options.standalone) {
    params.set("standalone", "true");
  }
  const query = params.toString();

  const res = await fetch(`/api/conversations${query ? `?${query}` : ""}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch conversations (${res.status})`);
  }
  return res.json();
}
