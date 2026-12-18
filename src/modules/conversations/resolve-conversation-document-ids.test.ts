import { describe, expect, test } from "bun:test";
import type { Conversation } from "./types";
import { resolveConversationDocumentIds } from "./send-message.service";

describe("resolveConversationDocumentIds", () => {
  test("unions project and conversation documents for project chats", async () => {
    const calls: Array<[string, string]> = [];
    const conversation: Conversation = {
      id: "conversation-1",
      projectId: "project-1",
      title: "Chat",
    };

    const ids = await resolveConversationDocumentIds(
      conversation,
      async (projectId, conversationId) => {
        calls.push([projectId, conversationId]);
        return ["project-doc", "conversation-doc"];
      },
      async () => {
        throw new Error("standalone lookup should not run");
      },
    );

    expect(calls).toEqual([["project-1", "conversation-1"]]);
    expect(ids).toEqual(["project-doc", "conversation-doc"]);
  });

  test("uses only conversation documents for standalone chats", async () => {
    const calls: string[] = [];
    const conversation: Conversation = {
      id: "conversation-2",
      projectId: null,
      title: "Standalone",
    };

    const ids = await resolveConversationDocumentIds(
      conversation,
      async () => {
        throw new Error("project lookup should not run");
      },
      async (conversationId) => {
        calls.push(conversationId);
        return ["conversation-only-doc"];
      },
    );

    expect(calls).toEqual(["conversation-2"]);
    expect(ids).toEqual(["conversation-only-doc"]);
  });
});
