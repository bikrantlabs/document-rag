import { connectDB } from "./src/lib/db";
import { config } from "dotenv";
import { uploadAllDocuments } from "./src/utils/upload-all-documents";
import { loadConfig } from "./src/config/config";
import { getContextService } from "./src/modules/conversations/get-context.service";

// Load and validate the config before the app connects to the DB, uploads
// documents, or calls any AI endpoint. Missing configs are created automatically.
loadConfig();

config({
  path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
});

await connectDB();

const projectId = process.argv[2];
if (!projectId) {
  throw new Error("Usage: bun index.ts <projectId>");
}

// Upload documents, chunk it, and save in db
await uploadAllDocuments(projectId);

const query = "What is Software Configuration Management? Why do we need Configuration Management? Explain different tasks in SCM Process.";

const data = await getContextService(query)

console.log("Best Results", data);
