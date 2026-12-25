/// <reference types="@cloudflare/vitest-plugin/types" />
import { SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";

const MCP_HEADERS = {
  "Content-Type": "application/json",
  Accept: "application/json, text/event-stream",
  "MCP-Protocol-Version": "2026-07-28",
  Host: "localhost",
};

function mcpBody(method: string, params: Record<string, unknown>, id = 1) {
  return JSON.stringify({
    jsonrpc: "2.0",
    id,
    method,
    params: {
      _meta: {
        "io.modelcontextprotocol/protocolVersion": "2026-07-28",
        "io.modelcontextprotocol/clientCapabilities": {},
      },
      ...params,
    },
  });
}

// Sends 20 concurrent create_note calls with different IDs and verifies each
// response references the caller's own ID — proving the factory builds a fresh
// McpServer per request and request data is never shared between isolates.
describe("stateless notes server", () => {
  it("returns each caller's own ID in 20 concurrent create_note calls", async () => {
    const ids = Array.from({ length: 20 }, (_, i) => `test-concurrent-${i}`);

    const responses = await Promise.all(
      ids.map((id, i) =>
        SELF.fetch("http://localhost/mcp", {
          method: "POST",
          headers: {
            ...MCP_HEADERS,
            "Mcp-Method": "tools/call",
            "Mcp-Name": "create_note",
          },
          body: mcpBody(
            "tools/call",
            { name: "create_note", arguments: { id, text: `note for ${id}` } },
            i + 1
          ),
        })
      )
    );

    for (let i = 0; i < responses.length; i++) {
      expect(responses[i].status).toBe(200);
      const data = (await responses[i].json()) as {
        result?: { content?: Array<{ text: string }> };
      };
      const text = data.result?.content?.[0]?.text ?? "";
      expect(text).toContain(ids[i]);
    }
  });

  it("list_notes returns structured content", async () => {
    const res = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "tools/call", "Mcp-Name": "list_notes" },
      body: mcpBody("tools/call", { name: "list_notes", arguments: { limit: 10 } }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as { result?: { structuredContent?: unknown } };
    expect(data.result?.structuredContent).toBeDefined();
  });
});
