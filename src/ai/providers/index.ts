import { getConfig } from "../../config/config";
import type { EmbeddingProvider } from "../embedding-provider.interface";
import type { LLMProvider } from "../llm-provider.interface";
import { OpenAIEmbeddingProvider, OpenAILLMProvider } from "./openai";

export { OpenAIEmbeddingProvider, OpenAILLMProvider };

let llmProvider: LLMProvider | null = null;
let embeddingProvider: EmbeddingProvider | null = null;

/** Single place to swap the active provider as more implementations are added. */
export function getLLMProvider(): LLMProvider {
  llmProvider ??= new OpenAILLMProvider({
    API_KEY: process.env.GROQ_API_KEY!, // TODO: Read encrypted API key and decrypt and pass it here.
    BASE_URL: getConfig().OPENAI_API.BASE_URL,
    MODEL_NAME: getConfig().OPENAI_API.MODEL_NAME,
  });
  return llmProvider;
}

export function getEmbeddingProvider(): EmbeddingProvider {
  embeddingProvider ??= new OpenAIEmbeddingProvider(getConfig().embeddingModel);
  return embeddingProvider;
}
