// Send Message service collocates a two-way chat between user and assistant.
// User instantiates with a message, the service generates embeddings, gets the
// relevant chunks, then streams the assistant's reply. If no conversationId is
// passed, a new conversation is created first.
//
// It deliberately knows nothing about HTTP/SSE. The route turns `events` into
// an SSE response.

import type { RetrievedContext } from "@/src/shared/types";
import { reciprocalRankFusion } from "@/src/utils/reciprocal-rank-fusion";
import type { ChatMessage } from "../../ai/llm-provider.interface";
import { getEmbeddingProvider, getLLMProvider } from "../../ai/providers";
import { TOP_N } from "../../constants";
import { chunkRepo } from "../../repository/chunk.repo";
import { chunksToContext } from "../../utils/chunks-to-string";
import { messageRepo } from "../messages/message.repo";
import { conversationRepo } from "./conversation.repo";
import type { Conversation } from "./types";
import { createConversationUseCase } from "./usecases/create-conversation.usecase";
import { createMessageUseCase } from "./usecases/create-message.usecase";
import { StreamMessageUseCase } from "./usecases/stream-message.usecase";

export type SendMessageEvent =
  | { type: "token"; token: string }
  | { type: "done"; messageId: string; retrievedContext: string };

export async function sendMessageService(data: {
  message: string;
  conversationId?: string;
  projectId?: string | null;
}): Promise<{
  conversation: Conversation;
  events: AsyncGenerator<SendMessageEvent>;
}> {
  const { message, conversationId, projectId = null } = data;

  const conversation = conversationId
    ? await conversationRepo.findById(conversationId)
    : await createConversationUseCase({
        title: await getLLMProvider().generateConversationTitle(message),
        projectId,
      });

  if (!conversation) {
    throw new Error("Conversation not found");
  }
  const conversationIdValue = conversation.id;

  // Load prior turns before persisting the new user message, so history does
  // not include the message we are about to answer.
  const history: ChatMessage[] = conversationId
    ? (await messageRepo.findByConversationId(conversationIdValue)).map(
        (m) => ({
          role: m.role,
          content: m.content,
        }),
      )
    : [];

  // First save user message
  await createMessageUseCase({
    content: message,
    conversationId: conversationIdValue,
    role: "user",
  });

  // Fetch the chunks from db.
  const questionEmbedding =
    await getEmbeddingProvider().generateEmbedding(message);

  const [vectorResult, fullTextResult] = await Promise.all([
    chunkRepo.vectorSearch(questionEmbedding, TOP_N),
    chunkRepo.fullTextSearch(message, TOP_N),
  ]);

  const fused = reciprocalRankFusion([vectorResult, fullTextResult], {
    limit: 3,
  });

  const streamMessage = new StreamMessageUseCase(getLLMProvider());

  async function* events(): AsyncGenerator<SendMessageEvent> {
    let answer = "";

    for await (const token of streamMessage.execute({
      question: message,
      context: JSON.stringify(chunksToContext(fused)),
      history,
    })) {
      answer += token;
      yield { type: "token", token };
    }

    const assistantMessage = await createMessageUseCase({
      content: answer,
      conversationId: conversationIdValue,
      role: "assistant",
    });

    yield {
      type: "done",
      messageId: assistantMessage.id,
      retrievedContext: JSON.stringify(chunksToContext(fused)),
    };
  }

  return { conversation, events: events() };
}
