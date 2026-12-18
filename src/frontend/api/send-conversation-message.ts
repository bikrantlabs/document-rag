import type { Conversation } from "@/src/modules/conversations/types";
import type { RetrievedContext, Source } from "@/src/shared/types";

export type ConversationMessageEvent =
  | { type: "conversation"; conversation: Conversation }
  | { type: "sources"; sources: Source[] }
  | { type: "token"; token: string }
  | { type: "done"; messageId: string; retrievedSources: Source[] };

type SendConversationMessageOptions = {
  conversationId?: string | null;
  projectId?: string | null;
  signal?: AbortSignal;
};

/**
 * POSTs a message to a new or existing conversation and parses its SSE response.
 * EventSource can't POST, so the body is read manually.
 */
export async function* sendConversationMessage(
  message: string,
  {
    conversationId = null,
    projectId = null,
    signal,
  }: SendConversationMessageOptions = {},
): AsyncGenerator<ConversationMessageEvent> {
  const url = conversationId
    ? `/api/conversations/${encodeURIComponent(conversationId)}/messages`
    : "/api/conversations/start";
  const body = conversationId ? { message } : { message, projectId };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`Failed to send message (${res.status})`);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;

      let boundary = /\r?\n\r?\n/.exec(buffer);
      while (boundary) {
        const event = parseSseEvent(buffer.slice(0, boundary.index));
        buffer = buffer.slice(boundary.index + boundary[0].length);
        if (event) yield event;
        boundary = /\r?\n\r?\n/.exec(buffer);
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
}

function parseSseEvent(raw: string): ConversationMessageEvent | null {
  let name = "message";
  const data: string[] = [];

  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith("event:")) {
      name = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      data.push(line.slice("data:".length).replace(/^ /, ""));
    }
  }

  if (data.length === 0) return null;

  const payload = JSON.parse(data.join("\n"));

  switch (name) {
    case "conversation":
      return { type: "conversation", conversation: payload as Conversation };
    case "sources":
      return { type: "sources", sources: (payload.sources ?? []) as Source[] };
    case "token":
      return { type: "token", token: String(payload.token ?? "") };
    case "done":
      return {
        type: "done",
        messageId: String(payload.messageId ?? ""),
        retrievedSources: (payload.retrievedSources ?? []) as Source[],
      };
    default:
      return null;
  }
}
