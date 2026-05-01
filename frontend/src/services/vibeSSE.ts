export async function streamChat(payload: {
  projectId: string;
  conversationId: string;
  message: string;
  clarificationResponse?: unknown;
  signal?: AbortSignal;
}, onEvent: (event: any) => void) {
  const response = await fetch("/api/vibe/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: payload.signal,
    body: JSON.stringify({
      project_id: payload.projectId,
      conversation_id: payload.conversationId,
      user_id: "demo-user",
      message: payload.message,
      clarification_response: payload.clarificationResponse ?? null,
    }),
  });
  if (!response.ok || !response.body) {
    throw new Error("stream failed");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  function yieldToUI(): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, 0));
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";
    for (const part of parts) {
      if (!part.startsWith("data: ")) continue;
      await yieldToUI();
      onEvent(JSON.parse(part.slice(6)));
    }
  }
}


export async function cancelChat(conversationId: string) {
  const response = await fetch(`/api/vibe/cancel/${conversationId}`, { method: "POST" });
  if (!response.ok) throw new Error("failed to cancel chat");
  return response.json();
}
