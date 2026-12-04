export type Message = {
  id: string;
  content: string;
  conversationId: string;
  role: "user" | "assistant";
  createdAt: Date;
};
