import OpenAI from "openai";
import { type EndpointConfig } from "../../config/config";
import {
  CONVERSATION_SYSTEM_PROMPT,
  RAG_SYSTEM_PROMPT,
} from "../../lib/prompts/rag-prompts";
import type {
  AnswerInput,
  ChatMessage,
  GenerationOptions,
  LLMProvider,
} from "../llm-provider.interface";
import type { EmbeddingProvider } from "../embedding-provider.interface";

function createClient(endpoint: EndpointConfig): OpenAI {
  return new OpenAI({
    baseURL: endpoint.BASE_URL,
    apiKey: endpoint.API_KEY,
  });
}

export class OpenAILLMProvider implements LLMProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(endpoint: EndpointConfig) {
    this.client = createClient(endpoint);
    this.model = endpoint.MODEL_NAME;
  }

  async *stream(
    input: AnswerInput,
    options?: GenerationOptions,
  ): AsyncIterable<string> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages: this.answerMessages(input),
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) yield content;
    }
  }

  async generateAnswer(
    input: AnswerInput,
    options?: GenerationOptions,
  ): Promise<string> {
    return this.complete(this.answerMessages(input), options);
  }

  async generateConversationTitle(
    message: string,
    options?: GenerationOptions,
  ): Promise<string> {
    return this.complete(
      [
        { role: "system", content: CONVERSATION_SYSTEM_PROMPT },
        {
          role: "user",
          content: `
    User message:
    ${message}
    `,
        },
      ],
      options,
    );
  }

  private answerMessages(input: AnswerInput): ChatMessage[] {
    const context = input.context?.trim();
    const content = context
      ? `
      Retrieved document context:

      ${context}

      User message:
      ${input.question}
    `
      : input.question;

    return [
      { role: "system", content: RAG_SYSTEM_PROMPT },
      ...(input.history ?? []),
      { role: "user", content },
    ];
  }

  private async complete(
    messages: ChatMessage[],
    options?: GenerationOptions,
  ): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: options?.temperature,
      max_tokens: options?.maxTokens,
    });

    return response.choices[0]?.message?.content ?? "";
  }
}

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(endpoint: EndpointConfig) {
    this.client = createClient(endpoint);
    this.model = endpoint.MODEL_NAME;
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const response = await this.client.embeddings.create({
      model: this.model,
      input: text,
    });

    const embedding = response.data[0]?.embedding;
    if (!embedding) {
      throw new Error("Error calculating embedding for text: " + text);
    }

    return embedding;
  }
}
