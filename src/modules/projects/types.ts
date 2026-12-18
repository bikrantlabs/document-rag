export type Project = {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export class ProjectNotFoundError extends Error {
  constructor(id: string) {
    super(`Project not found: ${id}`);
    this.name = "ProjectNotFoundError";
  }
}

export class ProjectNameConflictError extends Error {
  constructor(name: string) {
    super(`Project name already exists: ${name}`);
    this.name = "ProjectNameConflictError";
  }
}
