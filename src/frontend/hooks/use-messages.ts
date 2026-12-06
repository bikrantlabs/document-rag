import { useQuery } from "@tanstack/react-query";
import { getMessages } from "../api/getMessages";
import { DEFAULT_PAGE_SIZE, type PaginatedOptions } from "@/src/shared/types";

export function useMessages(
  conversationId: string,
  options: PaginatedOptions = {},
) {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;

  return useQuery({
    queryKey: ["conversations", conversationId, "messages", { limit, offset }],
    queryFn: () => getMessages(conversationId, { limit, offset }),
    enabled: conversationId.length > 0,
    // Keep the previous page when paginating the same conversation, but never
    // show another conversation's messages while the new one loads.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === conversationId ? previousData : undefined,
  });
}
