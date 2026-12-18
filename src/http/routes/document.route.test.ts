import { describe, expect, test } from "bun:test";
import { api } from "../app";

const postDocument = (form: FormData) =>
  api.fetch(
    new Request("http://test/api/documents", {
      method: "POST",
      body: form,
    }),
  );

describe("POST /api/documents validation", () => {
  test("requires exactly one scope", async () => {
    const form = new FormData();
    form.set("file", new File(["hello"], "notes.txt", { type: "text/plain" }));
    expect((await postDocument(form)).status).toBe(400);

    form.set("projectId", crypto.randomUUID());
    form.set("conversationId", crypto.randomUUID());
    expect((await postDocument(form)).status).toBe(400);
  });

  test("requires a file", async () => {
    const form = new FormData();
    form.set("projectId", crypto.randomUUID());
    expect((await postDocument(form)).status).toBe(400);
  });

  test("rejects unsupported extensions with 415", async () => {
    const form = new FormData();
    form.set("file", new File(["# title"], "notes.md", { type: "text/markdown" }));
    form.set("projectId", crypto.randomUUID());
    expect((await postDocument(form)).status).toBe(415);
  });

  test("rejects non-uuid scope values", async () => {
    const form = new FormData();
    form.set("file", new File(["hello"], "notes.txt", { type: "text/plain" }));
    form.set("projectId", "not-a-uuid");
    expect((await postDocument(form)).status).toBe(400);
  });
});

const deleteDocument = (path: string) =>
  api.fetch(new Request(`http://test${path}`, { method: "DELETE" }));

describe("DELETE scoped document", () => {
  test("rejects invalid project document params", async () => {
    expect(
      (
        await deleteDocument(
          `/api/projects/not-a-uuid/documents/${crypto.randomUUID()}`,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await deleteDocument(
          `/api/projects/${crypto.randomUUID()}/documents/not-a-uuid`,
        )
      ).status,
    ).toBe(400);
  });

  test("rejects invalid conversation document params", async () => {
    expect(
      (
        await deleteDocument(
          `/api/conversations/not-a-uuid/documents/${crypto.randomUUID()}`,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await deleteDocument(
          `/api/conversations/${crypto.randomUUID()}/documents/not-a-uuid`,
        )
      ).status,
    ).toBe(400);
  });
});
