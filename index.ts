import { connectDB } from "./src/lib/db";
import { config } from "dotenv";
import { uploadAllDocuments } from "./src/utils/upload-all-documents";
import { getEmbeddingProvider, getLLMProvider } from "./src/ai/providers";
import { chunkRepo } from "./src/repository/chunk.repo";
import { TOP_N } from "./src/constants";
import { loadConfig } from "./src/config/config";
import { reciprocalRankFusion } from "./src/utils/reciprocal-rank-fusion";

// Load and validate the config before the app connects to the DB, uploads
// documents, or calls any AI endpoint. Missing configs are created automatically.
loadConfig();

config({
  path: process.env.NODE_ENV === "production" ? ".env" : ".env.local",
});

await connectDB();

// Upload documents, chunk it, and save in db
uploadAllDocuments();

const query = "Explain Hooker's Principle.";
const question = `Instruct: Given a question, retrieve relevant passages from documents that answer the question. Query: ${query}`;
const questionEmbedding =
  await getEmbeddingProvider().generateEmbedding(question);

const [vectorResult, fullTextResult] = await Promise.all([
  chunkRepo.vectorSearch(questionEmbedding, TOP_N),
  chunkRepo.fullTextSearch(query, TOP_N),
]);
// console.log("Vector results:", vectorResult);
const fused = reciprocalRankFusion([vectorResult, fullTextResult], {
  limit: 3,
});

console.log("Fused Results", fused);
// console.log(topChunks);
const context = JSON.stringify(
  vectorResult.map((chunk) => ({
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
