import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getConversations } from "../api/getConversations";
import { DEFAULT_PAGE_SIZE, type PaginatedOptions } from "@/src/shared/types";

export function useConversations(options: PaginatedOptions = {}) {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;

  return useQuery({
    queryKey: ["conversations", { limit, offset }],
    queryFn: () => getConversations({ limit, offset }),
    placeholderData: keepPreviousData,
  });
}
