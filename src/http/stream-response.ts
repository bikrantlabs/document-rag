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
    let disconnected = false;
    stream.onAbort(() => {
      disconnected = true;
    });

    const safeWrite = async (eventName: string, data: string) => {
      if (disconnected) return;
      try {
        await stream.writeSSE({ event: eventName, data });
      } catch {
        // Client disconnected mid-stream. Stop writing, but keep draining
        // `events` below so sendMessageService runs to completion and saves the
        // full assistant message.
        disconnected = true;
      }
    };

    // Let the client know which conversation was created before tokens arrive.
    await safeWrite("conversation", JSON.stringify(conversation));

    for await (const event of events as AsyncGenerator<SendMessageEvent>) {
      if (event.type === "sources") {
        await safeWrite("sources", JSON.stringify({ sources: event.sources }));
      } else if (event.type === "token") {
        await safeWrite("token", JSON.stringify({ token: event.token }));
      } else {
        await safeWrite(
          "done",
          JSON.stringify({
            messageId: event.messageId,
            retrievedSources: event.retrievedSources,
          }),
        );
      }

      // Intentionally do not break on disconnect: draining the generator lets
      // sendMessageService finish generating and persist the assistant reply.
    }
  });
}
