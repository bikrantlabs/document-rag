import { projectRepo } from "../project.repo";
import {
  ProjectNameConflictError,
  ProjectNotFoundError,
} from "../types";

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

export async function updateProjectUseCase(id: string, data: { name: string }) {
  try {
    const project = await projectRepo.update(id, data);
    if (!project) throw new ProjectNotFoundError(id);
    return project;
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ProjectNameConflictError(data.name);
    }
    throw error;
  }
}
