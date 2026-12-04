import { Hono } from "hono";
import { chatRoute } from "./routes/chat.route";
import { conversationRoute } from "./routes/conversation.route";

export const api = new Hono().basePath("/api");
api.route("/", chatRoute); // /api/chat/*
api.route("/", conversationRoute); // /api/conversations/*

api.get("/users", (c) => c.json([{ id: 1, name: "Test user" }]));

api.post("/documents", async (c) => {
  const body = await c.req.json();
  return c.json({ received: body }, 201); // replace with DB logic
});

api.notFound((c) => c.json({ error: "Not found" }, 404));

api.onError((err, c) => {
  console.error(err);
  return c.json({ error: "Internal server error" }, 500);
});
