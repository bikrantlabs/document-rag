import { Hono } from "hono";

const chatRoute = new Hono().basePath("/chat");

chatRoute.post("");
export { chatRoute };
