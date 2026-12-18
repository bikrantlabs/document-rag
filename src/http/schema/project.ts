import { z } from "zod";
import { paginationQuerySchema } from "./pagination";

export const projectIdParamSchema = z.object({
  projectId: z.uuid(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(255),
});

export const updateProjectSchema = createProjectSchema;

export const listProjectsQuerySchema = paginationQuerySchema;
