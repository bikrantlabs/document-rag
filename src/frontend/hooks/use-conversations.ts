import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  getConversations,
  type GetConversationsOptions,
} from "../api/getConversations";
import { deleteConversation } from "../api/deleteConversation";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";

export function useConversations(options: GetConversationsOptions = {}) {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;
  const projectId = options.projectId ?? null;
  const standalone = options.standalone ?? false;

  return useQuery({
    queryKey: ["conversations", { limit, offset, projectId, standalone }],
    queryFn: () => getConversations({ limit, offset, projectId, standalone }),
    placeholderData: keepPreviousData,
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (conversationId: string) => deleteConversation(conversationId),
    onSuccess: async (_data, conversationId) => {
      queryClient.removeQueries({
        queryKey: ["conversations", conversationId],
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
        queryClient.invalidateQueries({ queryKey: ["documents"] }),
      ]);
    },
  });
}
