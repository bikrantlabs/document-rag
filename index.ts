import { connectDB } from "./src/lib/db";
import { config } from "dotenv";
import { uploadAllDocuments } from "./src/utils/upload-all-documents";
import { generateEmbedding } from "./src/ai/generate-embedding";
import { chunkRepo } from "./src/repository/chunk.repo";
import { TOP_N } from "./src/constants";
import { loadConfig } from "./src/config/config";
import { generateAnswer } from "./src/ai/generate-answer";

// Load and validate the config before the app connects to the DB, uploads
// documents, or calls any AI endpoint. Missing configs are created automatically.
loadConfig();

config({
  path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
});

await connectDB();

// Upload documents, chunk it, and save in db
uploadAllDocuments();

const question =
  "Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: What are Hooker's seven general principles?";
const questionEmbedding = await generateEmbedding(question);

const topChunks = await chunkRepo.search(questionEmbedding, TOP_N);
console.log(topChunks);
const answer = await generateAnswer(question, topChunks);
console.log(answer);
