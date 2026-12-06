import { z } from "zod";
import { MAX_PAGE_SIZE } from "@/src/shared/types";

// Reusable pagination query params for any list endpoint.
// Extend with entity-specific filters, e.g.
//   paginationQuerySchema.extend({ projectId: z.uuid().optional() })
export const paginationQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
