// Send Message service collocates a two-way chat between user and assistant.
// User instantiates with a message, the service generates embeddings, gets the
// relevant chunks, then streams the assistant's reply. If no conversationId is
// passed, a new conversation is created first.
//
// It deliberately knows nothing about HTTP/SSE. The route turns `events` into
// an SSE response.

import type { Source } from "@/src/shared/types";
import type { ChatMessage } from "../../ai/llm-provider.interface";
import { getLLMProvider } from "../../ai/providers";
import { documentRepo } from "@/src/repository/document.repo";
import { messageRepo } from "../messages/message.repo";
import { conversationRepo } from "./conversation.repo";
import type { Conversation } from "./types";
import { createConversationUseCase } from "./usecases/create-conversation.usecase";
import { createMessageUseCase } from "./usecases/create-message.usecase";
import { StreamMessageUseCase } from "./usecases/stream-message.usecase";
import { getContextService } from "./get-context.service";

export type SendMessageEvent =
  | { type: "sources"; sources: Source[] }
  | { type: "token"; token: string }
  | { type: "done"; messageId: string; retrievedSources: Source[] };

export async function ensureConversationTitle(
  conversation: Conversation,
  message: string,
  generateTitle: (message: string) => Promise<string>,
  updateTitle: (
    id: string,
    title: string,
  ) => Promise<Conversation | null>,
): Promise<Conversation> {
  if (conversation.title !== null) return conversation;

  const title = await generateTitle(message);
  const updated = await updateTitle(conversation.id, title);
  return updated ?? { ...conversation, title };
}

export async function resolveConversationDocumentIds(
  conversation: Conversation,
  findProjectAndConversationDocuments: (
    projectId: string,
    conversationId: string,
  ) => Promise<string[]>,
  findConversationDocuments: (conversationId: string) => Promise<string[]>,
): Promise<string[]> {
  return conversation.projectId
    ? findProjectAndConversationDocuments(
        conversation.projectId,
        conversation.id,
      )
    : findConversationDocuments(conversation.id);
}

export async function sendMessageService(data: {
  message: string;
  conversationId?: string;
  projectId?: string | null;
}): Promise<{
  conversation: Conversation;
  events: AsyncGenerator<SendMessageEvent>;
}> {
  const { message, conversationId, projectId = null } = data;

  let conversation = conversationId
    ? await conversationRepo.findById(conversationId)
    : await createConversationUseCase({
        title: await getLLMProvider().generateConversationTitle(message),
        projectId,
      });

  if (!conversation) {
    throw new Error("Conversation not found");
  }
  if (conversation.title === null) {
    conversation = await ensureConversationTitle(
      conversation,
      message,
      (input) => getLLMProvider().generateConversationTitle(input),
      (id, title) => conversationRepo.updateTitle(id, title),
    );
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

  const documentIds = await resolveConversationDocumentIds(
    conversation,
    (projectId, conversationId) =>
      documentRepo.findIdsByProjectAndConversation(projectId, conversationId),
    (conversationId) => documentRepo.findIdsByConversation(conversationId),
  );

  const context = await getContextService(message, documentIds);
  const hasContext = context.length > 0;
  const streamMessage = new StreamMessageUseCase(getLLMProvider());

  const sources: Source[] = context.map((ctx, i) => ({
    ...ctx,
    ref: `S${i + 1}`,
  }));

  console.log("Passing sources: ", sources);

  async function* events(): AsyncGenerator<SendMessageEvent> {
    // Send sources before the first token so the client can turn [S1] refs
    // into clickable citations while the answer is still streaming.
    yield { type: "sources", sources };

    let answer = "";

    for await (const token of streamMessage.execute({
      question: message,
      context: hasContext ? JSON.stringify(sources) : undefined,
      history,
    })) {
      answer += token;
      yield { type: "token", token };
    }

    const assistantMessage = await createMessageUseCase({
      content: answer,
      conversationId: conversationIdValue,
      role: "assistant",
      sources,
    });

    yield {
      type: "done",
      messageId: assistantMessage.id,
      retrievedSources: sources,
    };
  }

  return { conversation, events: events() };
}
