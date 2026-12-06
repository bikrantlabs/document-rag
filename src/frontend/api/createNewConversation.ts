export async function createNewConversation(
  message: string,
  projectId: string | null,
) {
  const res = await fetch("/api/conversations", {
    method: "POST",
    body: JSON.stringify({
      message,
      projectId,
    }),
  });
}
