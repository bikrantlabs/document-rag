import { describe, expect, test } from "bun:test";
import type { Conversation } from "./types";
import { ensureConversationTitle } from "./send-message.service";

const draft: Conversation = {
  id: "conversation-1",
  projectId: null,
  title: null,
};

describe("ensureConversationTitle", () => {
  test("generates and persists a title for an untitled draft", async () => {
    const generated: string[] = [];
    const persisted: Array<[string, string]> = [];

    const result = await ensureConversationTitle(
      draft,
      "What is in my document?",
      async (message) => {
        generated.push(message);
        return "Document summary";
      },
      async (id, title) => {
        persisted.push([id, title]);
        return { ...draft, title };
      },
    );

    expect(generated).toEqual(["What is in my document?"]);
    expect(persisted).toEqual([["conversation-1", "Document summary"]]);
    expect(result.title).toBe("Document summary");
  });

  test("returns the saved conversation when updateTitle succeeds", async () => {
    const persistedConversation = { ...draft, title: "Persisted" };
    const result = await ensureConversationTitle(
      draft,
      "hello",
      async () => "Generated",
      async () => persistedConversation,
    );
    expect(result).toBe(persistedConversation);
  });

  test("does not regenerate a title for an already titled conversation", async () => {
    let calls = 0;
    const titled: Conversation = { ...draft, title: "Existing" };
    const result = await ensureConversationTitle(
      titled,
      "follow-up",
      async () => {
        calls += 1;
        return "Should not run";
      },
      async () => {
        calls += 1;
        return null;
      },
    );
    expect(calls).toBe(0);
    expect(result).toBe(titled);
  });
});
