import { z } from "zod";

export const uploadScopeSchema = z
  .object({
    projectId: z.uuid().optional(),
    conversationId: z.uuid().optional(),
  })
  .refine(
    (scope) =>
      Number(Boolean(scope.projectId)) + Number(Boolean(scope.conversationId)) ===
      1,
    { message: "Provide exactly one of projectId or conversationId." },
  );

export type UploadScopeInput = z.infer<typeof uploadScopeSchema>;
