import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { PaginatedOptions } from "@/src/shared/types";
import { DEFAULT_PAGE_SIZE } from "@/src/shared/types";
import {
  createProject,
  deleteProject,
  getProject,
  getProjects,
  updateProject,
} from "../api/projects";

export const projectKeys = {
  all: ["projects"] as const,
  list: (options: { limit: number; offset: number }) =>
    ["projects", "list", options] as const,
  detail: (projectId: string) => ["projects", "detail", projectId] as const,
};

export function useProjects(options: PaginatedOptions = {}) {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;

  return useQuery({
    queryKey: projectKeys.list({ limit, offset }),
    queryFn: () => getProjects({ limit, offset }),
    placeholderData: keepPreviousData,
  });
}

export function useProject(projectId: string | null | undefined) {
  return useQuery({
    queryKey: projectKeys.detail(projectId ?? ""),
    queryFn: () => getProject(projectId as string),
    enabled: Boolean(projectId),
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createProject,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      name,
    }: {
      projectId: string;
      name: string;
    }) => updateProject(projectId, { name }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (projectId: string) => deleteProject(projectId),
    onSuccess: async (_data, projectId) => {
      queryClient.removeQueries({ queryKey: projectKeys.detail(projectId) });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: projectKeys.all }),
        queryClient.invalidateQueries({ queryKey: ["conversations"] }),
      ]);
    },
  });
}
