import type { Context } from "hono";
import {
  sendMessageService,
  type SendMessageEvent,
} from "../modules/conversations/send-message.service";
import { streamSSE } from "hono/streaming";

export async function streamMessageResponse(
  c: Context,
  data: Parameters<typeof sendMessageService>[0],
) {
  // Resolve/create the conversation and fetch chunks before opening the stream,
  // so failures here can still return a normal error response.
  const { conversation, events } = await sendMessageService(data);

  return streamSSE(c, async (stream) => {
    // Let the client know which conversation was created before tokens arrive.
    await stream.writeSSE({
      event: "conversation",
      data: JSON.stringify(conversation),
    });

    for await (const event of events as AsyncGenerator<SendMessageEvent>) {
      if (event.type === "token") {
        await stream.writeSSE({
          event: "token",
          data: JSON.stringify({ token: event.token }),
        });
      } else {
        await stream.writeSSE({
          event: "done",
          data: JSON.stringify({ messageId: event.messageId }),
        });
      }
    }
  });
}
