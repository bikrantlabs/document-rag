import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import {
  conversationIdParamSchema,
  listConversationsQuerySchema,
  newConversationSchema,
  sendMessageSchema,
} from "../schema/conversation";
import { paginationQuerySchema } from "../schema/pagination";
import { streamMessageResponse } from "../stream-response";
import { getConversationsUseCase } from "@/src/modules/conversations/usecases/get-conversations.usecase";
import { getMessagesUseCase } from "@/src/modules/messages/usecases/get-messages.usecase";

const conversationRoute = new Hono().basePath("/conversations");

// List conversations (newest first), paginated
conversationRoute.get(
  "/",
  zValidator("query", listConversationsQuerySchema),
  async (c) => {
    const { limit, offset } = c.req.valid("query");
    const result = await getConversationsUseCase({ limit, offset });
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

// New conversation for first message
conversationRoute.post(
  "/",
  zValidator("json", newConversationSchema),
  async (c) => {
    const { message, projectId } = c.req.valid("json");
    return streamMessageResponse(c, { message, projectId });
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
