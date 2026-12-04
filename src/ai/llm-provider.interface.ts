export type MessageRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: MessageRole;
  content: string;
}

export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
}

export interface AnswerInput {
  question: string;
  context?: string;
  history?: ChatMessage[];
}

export interface LLMProvider {
  stream(
    input: AnswerInput,
    options?: GenerationOptions,
  ): AsyncIterable<string>;

  generateAnswer(
    input: AnswerInput,
    options?: GenerationOptions,
  ): Promise<string>;

  generateConversationTitle(
    message: string,
    options?: GenerationOptions,
  ): Promise<string>;
}
