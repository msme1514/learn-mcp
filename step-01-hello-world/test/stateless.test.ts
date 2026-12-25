/// <reference types="@cloudflare/vitest-plugin/types" />
import { SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";

type ToolCallResponse = {
  jsonrpc: "2.0";
  id: number;
  result: {
    content: Array<{ type: string; text: string }>;
  };
};

// Sends 20 concurrent greet calls and verifies each reply contains its own name.
// If McpServer were created once at module level instead of inside the factory,
// concurrent requests would share request-scoped state and names could collide.
describe("stateless greet", () => {
  it("returns each caller's own name in 20 concurrent requests", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `TestUser${i}`);

    const responses = await Promise.all(
      names.map((name, i) =>
        SELF.fetch("http://localhost/mcp", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json, text/event-stream",
            "MCP-Protocol-Version": "2026-07-28",
            "Mcp-Method": "tools/call",
            "Mcp-Name": "greet",
            Host: "localhost",
          },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: i + 1,
            method: "tools/call",
            params: {
              _meta: {
                "io.modelcontextprotocol/protocolVersion": "2026-07-28",
                "io.modelcontextprotocol/clientCapabilities": {},
              },
              name: "greet",
              arguments: { name },
            },
          }),
        })
      )
    );

    for (let i = 0; i < responses.length; i++) {
      expect(responses[i].status).toBe(200);
      const data = (await responses[i].json()) as ToolCallResponse;
      const text = data.result?.content?.[0]?.text ?? "";
      expect(text).toContain(names[i]);
    }
  });
});
