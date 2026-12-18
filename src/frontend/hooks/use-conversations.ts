import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  getConversations,
  type GetConversationsOptions,
} from "../api/getConversations";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";

export function useConversations(options: GetConversationsOptions = {}) {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;
  const projectId = options.projectId ?? null;

  return useQuery({
    queryKey: ["conversations", { limit, offset, projectId }],
    queryFn: () => getConversations({ limit, offset, projectId }),
    placeholderData: keepPreviousData,
  });
}
