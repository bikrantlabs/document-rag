export async function deleteConversation(
  conversationId: string,
): Promise<void> {
  const res = await fetch(
    `/api/conversations/${encodeURIComponent(conversationId)}`,
    { method: "DELETE" },
  );
  if (!res.ok) {
    let message = `Failed to delete conversation (${res.status})`;
    try {
      const payload = (await res.json()) as { error?: string };
      if (payload.error) message = payload.error;
    } catch {
      // Keep the status-based message when the response has no JSON body.
    }
    throw new Error(message);
  }
}
