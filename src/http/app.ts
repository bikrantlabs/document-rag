import { Hono } from "hono";
import { conversationRoute } from "./routes/conversation.route";
import { projectRoute } from "./routes/project.route";
export const api = new Hono().basePath("/api");
api.route("/", conversationRoute); // /api/conversations/*
api.route("/", projectRoute); // /api/projects/*

api.get("/users", (c) => {
  const users = [{ id: 1, name: "Test user" }];
  return c.json(users);
});

api.post("/documents", async (c) => {
  const body = await c.req.json();
  return c.json({ received: body }, 201); // replace with DB logic
});

api.notFound((c) => c.json({ error: "Not found" }, 404));

api.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});
