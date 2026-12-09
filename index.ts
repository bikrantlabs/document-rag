import { connectDB } from "./src/lib/db";
import { config } from "dotenv";
import { uploadAllDocuments } from "./src/utils/upload-all-documents";
import { getEmbeddingProvider, getLLMProvider } from "./src/ai/providers";
import { chunkRepo } from "./src/repository/chunk.repo";
import { TOP_N } from "./src/constants";
import { loadConfig } from "./src/config/config";

// Load and validate the config before the app connects to the DB, uploads
// documents, or calls any AI endpoint. Missing configs are created automatically.
loadConfig();

config({
  path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
});

await connectDB();

// Upload documents, chunk it, and save in db
uploadAllDocuments();

const query = "Explain hooker's principle";
const question = `Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: ${query}`;
const questionEmbedding =
  await getEmbeddingProvider().generateEmbedding(question);

const topChunks = await chunkRepo.search(questionEmbedding, TOP_N);
// console.log(topChunks);
const context = JSON.stringify(
  topChunks.map((chunk) => ({
    chunkId: chunk.id,
    documentId: chunk.documentId,
    pageStart: chunk.pageStart,
    pageEnd: chunk.pageEnd,
    content: chunk.text,
  })),
  null,
  2,
);
// const answer = await getLLMProvider().generateAnswer({
//   question: query,
//   context,
// });
// console.log(answer);
