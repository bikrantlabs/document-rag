export type Conversation = {
  id: string;
  projectId: string | null;
  title: string | null;
};

export class ConversationNotFoundError extends Error {
  constructor(id: string) {
    super(`Conversation not found: ${id}`);
    this.name = "ConversationNotFoundError";
  }
}
