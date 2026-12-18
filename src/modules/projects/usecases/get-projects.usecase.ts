import type { PaginatedOptions } from "../../../shared/types";
import { projectRepo } from "../project.repo";

export async function getProjectsUseCase(opts?: PaginatedOptions) {
  return projectRepo.list(opts);
}
