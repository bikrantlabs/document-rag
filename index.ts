import { connectDB } from "./src/lib/db";
import { config } from "dotenv";
import { uploadAllDocuments } from "./src/utils/upload-all-documents";
import { getEmbeddingProvider, getLLMProvider } from "./src/ai/providers";
import { chunkRepo } from "./src/repository/chunk.repo";
import { TOP_N } from "./src/constants";
import { loadConfig } from "./src/config/config";
import { reciprocalRankFusion } from "./src/utils/reciprocal-rank-fusion";
import { getContextService } from "./src/modules/conversations/get-context.service";

// Load and validate the config before the app connects to the DB, uploads
// documents, or calls any AI endpoint. Missing configs are created automatically.
loadConfig();

config({
  path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
});

await connectDB();

// Upload documents, chunk it, and save in db
uploadAllDocuments();

const query = "What is Software Configuration Management? Why do we need Configuration Management? Explain different tasks in SCM Process.";
const question = `Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: ${query}`;

const data = await getContextService(query)

console.log("Fused Results", data);
// console.log(topChunks);
// const answer = await getLLMProvider().generateAnswer({
//   question: query,
//   context,
// });
// console.log(answer);
