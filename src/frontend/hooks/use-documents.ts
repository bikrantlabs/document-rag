import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteConversationDocument,
  deleteProjectDocument,
  getConversationDocuments,
  getProjectDocuments,
  uploadDocument,
  type UploadDocumentScope,
} from "../api/documents";

export const documentKeys = {
  all: ["documents"] as const,
  project: (projectId: string) =>
    ["documents", "project", projectId] as const,
  conversation: (conversationId: string) =>
    ["documents", "conversation", conversationId] as const,
};

export function useProjectDocuments(projectId: string | null | undefined) {
  return useQuery({
    queryKey: documentKeys.project(projectId ?? ""),
    queryFn: () => getProjectDocuments(projectId as string),
    enabled: Boolean(projectId),
  });
}

export function useConversationDocuments(
  conversationId: string | null | undefined,
) {
  return useQuery({
    queryKey: documentKeys.conversation(conversationId ?? ""),
    queryFn: () => getConversationDocuments(conversationId as string),
    enabled: Boolean(conversationId),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UploadDocumentScope & { file: File }) =>
      uploadDocument(input),
    onSuccess: async (_result, input) => {
      const queryKey =
        "projectId" in input
          ? documentKeys.project(input.projectId)
          : documentKeys.conversation(input.conversationId);
      await queryClient.invalidateQueries({ queryKey });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UploadDocumentScope & { documentId: string }) =>
      "projectId" in input
        ? deleteProjectDocument(input.projectId, input.documentId)
        : deleteConversationDocument(input.conversationId, input.documentId),
    onSuccess: async (_result, input) => {
      const queryKey =
        "projectId" in input
          ? documentKeys.project(input.projectId)
          : documentKeys.conversation(input.conversationId);
      await queryClient.invalidateQueries({ queryKey });
    },
  });
}
