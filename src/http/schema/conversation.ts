import { z } from "zod";

export const createConversationSchema = z.object({
  title: z.string().min(1).max(255),
  projectId: z.uuid().nullish(), // standalone if omitted or null
});

export const newConversationSchema = z.object({
  message: z.string().min(1),
  projectId: z.uuid().nullish(), // standalone if omitted or null
});

export const sendMessageSchema = z.object({
  message: z.string().min(1),
});

export const conversationIdParamSchema = z.object({
  conversationId: z.uuid(),
});
// type for use in services or repositories
export type CreateConversation = z.infer<typeof createConversationSchema>;
export type NewConversation = z.infer<typeof newConversationSchema>;
