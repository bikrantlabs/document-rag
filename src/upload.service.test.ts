import { describe, expect, test } from "bun:test";
import { resolveUploadScope, uploadService } from "./upload.service";

describe("resolveUploadScope", () => {
  test("accepts a project-only scope", () => {
    expect(resolveUploadScope({ projectId: "project-1" })).toEqual({
      projectId: "project-1",
    });
  });

  test("accepts a conversation-only scope", () => {
    expect(resolveUploadScope({ conversationId: "conversation-1" })).toEqual({
      conversationId: "conversation-1",
    });
  });

  test("rejects when neither target is provided", () => {
    expect(() => resolveUploadScope({})).toThrow(
      "exactly one of projectId or conversationId",
    );
  });

  test("rejects when both targets are provided", () => {
    expect(() =>
      resolveUploadScope({
        projectId: "project-1",
        conversationId: "conversation-1",
      }),
    ).toThrow("exactly one of projectId or conversationId");
  });
});

describe("uploadService.upload", () => {
  test("rejects unsupported extensions before touching the database", async () => {
    await expect(
      uploadService.upload({
        sourcePath: "/tmp/notes.md",
        displayName: "notes.md",
        projectId: crypto.randomUUID(),
      }),
    ).rejects.toThrow("Unsupported file type");
  });
});
