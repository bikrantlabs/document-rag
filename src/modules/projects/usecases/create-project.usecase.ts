import { projectRepo } from "../project.repo";
import { ProjectNameConflictError } from "../types";

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

export async function createProjectUseCase(data: { name: string }) {
  try {
    return await projectRepo.create(data);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ProjectNameConflictError(data.name);
    }
    throw error;
  }
}
