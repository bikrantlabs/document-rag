import { Hono } from "hono";
import { conversationRoute } from "./routes/conversation.route";
import { documentRoute } from "./routes/document.route";
import { projectRoute } from "./routes/project.route";
export const api = new Hono().basePath("/api");
api.route("/", conversationRoute); // /api/conversations/*
api.route("/", projectRoute); // /api/projects/*
api.route("/", documentRoute); // /api/documents, scoped document lists

api.get("/users", (c) => {
  const users = [{ id: 1, name: "Test user" }];
  return c.json(users);
});

api.notFound((c) => c.json({ error: "Not found" }, 404));

api.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});
