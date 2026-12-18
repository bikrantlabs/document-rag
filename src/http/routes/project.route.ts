import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  createProjectSchema,
  listProjectsQuerySchema,
  projectIdParamSchema,
  updateProjectSchema,
} from "../schema/project";
import { createProjectUseCase } from "@/src/modules/projects/usecases/create-project.usecase";
import { deleteProjectUseCase } from "@/src/modules/projects/usecases/delete-project.usecase";
import { getProjectUseCase } from "@/src/modules/projects/usecases/get-project.usecase";
import { getProjectsUseCase } from "@/src/modules/projects/usecases/get-projects.usecase";
import { updateProjectUseCase } from "@/src/modules/projects/usecases/update-project.usecase";
import {
  ProjectNameConflictError,
  ProjectNotFoundError,
} from "@/src/modules/projects/types";

const projectRoute = new Hono().basePath("/projects");

projectRoute.get(
  "/",
  zValidator("query", listProjectsQuerySchema),
  async (c) => {
    const { limit, offset } = c.req.valid("query");
    const result = await getProjectsUseCase({ limit, offset });
    return c.json(result);
  },
);

projectRoute.post(
  "/",
  zValidator("json", createProjectSchema),
  async (c) => {
    const data = c.req.valid("json");
    try {
      const project = await createProjectUseCase(data);
      return c.json(project, 201);
    } catch (error) {
      if (error instanceof ProjectNameConflictError) {
        return c.json({ error: error.message }, 409);
      }
      throw error;
    }
  },
);

projectRoute.get(
  "/:projectId",
  zValidator("param", projectIdParamSchema),
  async (c) => {
    const { projectId } = c.req.valid("param");
    try {
      return c.json(await getProjectUseCase(projectId));
    } catch (error) {
      if (error instanceof ProjectNotFoundError) {
        return c.json({ error: error.message }, 404);
      }
      throw error;
    }
  },
);

projectRoute.patch(
  "/:projectId",
  zValidator("param", projectIdParamSchema),
  zValidator("json", updateProjectSchema),
  async (c) => {
    const { projectId } = c.req.valid("param");
    const data = c.req.valid("json");
    try {
      return c.json(await updateProjectUseCase(projectId, data));
    } catch (error) {
      if (error instanceof ProjectNotFoundError) {
        return c.json({ error: error.message }, 404);
      }
      if (error instanceof ProjectNameConflictError) {
        return c.json({ error: error.message }, 409);
      }
      throw error;
    }
  },
);

projectRoute.delete(
  "/:projectId",
  zValidator("param", projectIdParamSchema),
  async (c) => {
    const { projectId } = c.req.valid("param");
    try {
      await deleteProjectUseCase(projectId);
      return c.body(null, 204);
    } catch (error) {
      if (error instanceof ProjectNotFoundError) {
        return c.json({ error: error.message }, 404);
      }
      throw error;
    }
  },
);

export { projectRoute };
