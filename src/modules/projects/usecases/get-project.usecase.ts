import { projectRepo } from "../project.repo";
import { ProjectNotFoundError } from "../types";

export async function getProjectUseCase(id: string) {
  const project = await projectRepo.findById(id);
  if (!project) throw new ProjectNotFoundError(id);
  return project;
}
