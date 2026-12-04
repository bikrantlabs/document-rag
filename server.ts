import index from "./src/frontend/index.html";
import { api } from "./src/http/app";
import { connectDB } from "./src/lib/db";
import { loadConfig } from "./src/config/config";

loadConfig();
await connectDB();

const server = Bun.serve({
  routes: {
    "/api/*": api.fetch, // Hono handles the API
    "/*": index, // React app
  },
  development: process.env.NODE_ENV !== "production",
  port: Number(process.env.PORT) || 3000,
});

console.log(`Server running on ${server.url}`);
