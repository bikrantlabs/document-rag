import { Hono, type Context } from "hono";
import { streamSSE } from "hono/streaming";
import { zValidator } from "@hono/zod-validator";
import {
  conversationIdParamSchema,
  newConversationSchema,
  sendMessageSchema,
} from "../schema/conversation";
import {
  sendMessageService,
  type SendMessageEvent,
} from "../../modules/conversations/send-message.service";
import { streamMessageResponse } from "../stream-response";

const conversationRoute = new Hono().basePath("/conversations");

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
