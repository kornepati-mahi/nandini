// Minimal MCP workflow hooks for PoC routing/alerts
// Uses Vite env var: VITE_MCP_SERVER_URL

type McpEvent = {
  type: string;
  payload: unknown;
};

function getMcpBase(): string {
  const url = import.meta.env.VITE_MCP_SERVER_URL as string | undefined;
  if (!url) throw new Error("Missing VITE_MCP_SERVER_URL");
  return url.replace(/\/$/, "");
}

export async function emitEvent(event: McpEvent): Promise<void> {
  const res = await fetch(`${getMcpBase()}/events`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(event),
  });
  if (!res.ok) throw new Error(`MCP emit failed ${res.status}`);
}

export async function routeDocument(documentId: string, department: string): Promise<void> {
  await emitEvent({ type: "document.routed", payload: { documentId, department } });
}


