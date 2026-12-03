import OpenAI from "openai";
import { getConfig, type EndpointConfig } from "../config/config";

const clients = new Map<string, OpenAI>();

function getClient(endpoint: EndpointConfig): OpenAI {
  const cacheKey = `${endpoint.BASE_URL}\n${endpoint.API_KEY}`;
  let client = clients.get(cacheKey);

  if (client === undefined) {
    client = new OpenAI({
      baseURL: endpoint.BASE_URL,
      apiKey: process.env.GROQ_API_KEY,
    });
    clients.set(cacheKey, client);
  }

  return client;
}

export function getChatClient(): OpenAI {
  return getClient(getConfig().OPENAI_API);
}

export function getEmbeddingClient(): OpenAI {
  return getClient(getConfig().embeddingModel);
}

export function getChatModel(): string {
  return getConfig().OPENAI_API.MODEL_NAME;
}

export function getEmbeddingModel(): string {
  return getConfig().embeddingModel.MODEL_NAME;
}
