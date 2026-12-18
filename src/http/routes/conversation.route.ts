import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  conversationIdParamSchema,
  createConversationSchema,
  listConversationsQuerySchema,
  newConversationSchema,
  sendMessageSchema,
} from "../schema/conversation";
import { paginationQuerySchema } from "../schema/pagination";
import { streamMessageResponse } from "../stream-response";
import { createConversationUseCase } from "@/src/modules/conversations/usecases/create-conversation.usecase";
import { getConversationsUseCase } from "@/src/modules/conversations/usecases/get-conversations.usecase";
import { ConversationNotFoundError } from "@/src/modules/conversations/types";
import { deleteConversationUseCase } from "@/src/modules/conversations/usecases/delete-conversation.usecase";
import { getMessagesUseCase } from "@/src/modules/messages/usecases/get-messages.usecase";

const conversationRoute = new Hono().basePath("/conversations");

// List conversations (newest first), paginated
conversationRoute.get(
  "/",
  zValidator("query", listConversationsQuerySchema),
  async (c) => {
    const { limit, offset, projectId, standalone } = c.req.valid("query");
    const result = await getConversationsUseCase({
      limit,
      offset,
      projectId,
      standalone,
    });
    return c.json(result);
  },
);

// List messages for a conversation (oldest first), paginated
conversationRoute.get(
  "/:conversationId/messages",
  zValidator("param", conversationIdParamSchema),
  zValidator("query", paginationQuerySchema),
  async (c) => {
    const { conversationId } = c.req.valid("param");
    const { limit, offset } = c.req.valid("query");
    const result = await getMessagesUseCase(conversationId, { limit, offset });
    return c.json(result);
  },
);

// Create a draft conversation without sending a message yet
conversationRoute.post(
  "/",
  zValidator("json", createConversationSchema),
  async (c) => {
    const data = c.req.valid("json");
    const conversation = await createConversationUseCase({
      title: data.title,
      projectId: data.projectId,
    });
    return c.json(conversation, 201);
  },
);

// New conversation for first message (creates conversation and streams reply)
conversationRoute.post(
  "/start",
  zValidator("json", newConversationSchema),
  async (c) => {
    const { message, projectId } = c.req.valid("json");
    return streamMessageResponse(c, { message, projectId });
  },
);

// Delete a conversation and clean up unreferenced documents
conversationRoute.delete(
  "/:conversationId",
  zValidator("param", conversationIdParamSchema),
  async (c) => {
    const { conversationId } = c.req.valid("param");
    try {
      await deleteConversationUseCase(conversationId);
      return c.body(null, 204);
    } catch (error) {
      if (error instanceof ConversationNotFoundError) {
        return c.json({ error: error.message }, 404);
      }
      throw error;
    }
  },
);

// Send a message to an existing conversation
conversationRoute.post(
  "/:conversationId/messages",
  zValidator("param", conversationIdParamSchema),
  zValidator("json", sendMessageSchema),
  async (c) => {
    const { conversationId } = c.req.valid("param");
    const { message } = c.req.valid("json");
    return streamMessageResponse(c, { message, conversationId });
  },
);

export { conversationRoute };
