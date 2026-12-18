import type { Project } from "@/src/modules/projects/types";
import type { PaginatedOptions, PaginatedResult } from "@/src/shared/types";

async function request<T>(
  path: string,
  init: RequestInit | undefined,
  action: string,
): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let message = `Failed to ${action} (${res.status})`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      // Keep the status-based message when the response has no JSON body.
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function getProjects(
  pagination: PaginatedOptions = {},
): Promise<PaginatedResult<Project>> {
  const params = new URLSearchParams();
  if (pagination.limit !== undefined) {
    params.set("limit", String(pagination.limit));
  }
  if (pagination.offset !== undefined) {
    params.set("offset", String(pagination.offset));
  }
  const query = params.toString();
  return request<PaginatedResult<Project>>(
    `/api/projects${query ? `?${query}` : ""}`,
    undefined,
    "fetch projects",
  );
}

export async function getProject(projectId: string): Promise<Project> {
  return request<Project>(
    `/api/projects/${encodeURIComponent(projectId)}`,
    undefined,
    "fetch project",
  );
}

export async function createProject(input: {
  name: string;
}): Promise<Project> {
  return request<Project>(
    "/api/projects",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    "create project",
  );
}

export async function updateProject(
  projectId: string,
  input: { name: string },
): Promise<Project> {
  return request<Project>(
    `/api/projects/${encodeURIComponent(projectId)}`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    "update project",
  );
}

export async function deleteProject(projectId: string): Promise<void> {
  const res = await fetch(
    `/api/projects/${encodeURIComponent(projectId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    let message = `Failed to delete project (${res.status})`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      // Keep the status-based message when the response has no JSON body.
    }
    throw new Error(message);
  }
}
