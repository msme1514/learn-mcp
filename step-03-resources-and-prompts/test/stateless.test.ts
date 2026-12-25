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

describe("step-03: resources, prompts and tools", () => {
  it("creates a note then reads it back as a resource", async () => {
    // Create the note via tool
    const createRes = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "tools/call", "Mcp-Name": "create_note" },
      body: mcpBody("tools/call", {
        name: "create_note",
        arguments: { id: "res-test-note", text: "Test note for resource read." },
      }),
    });
    expect(createRes.status).toBe(200);

    // Read it back as a resource
    const readRes = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "resources/read", "Mcp-Name": "note://res-test-note" },
      body: mcpBody("resources/read", { uri: "note://res-test-note" }),
    });
    expect(readRes.status).toBe(200);
    const readData = (await readRes.json()) as {
      result?: { contents?: Array<{ text: string }> };
    };
    expect(readData.result?.contents?.[0]?.text).toContain("Test note for resource read.");
  });

  it("resources/list includes notes as resources", async () => {
    // First ensure at least one note exists (created by previous test or seeded here)
    await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "tools/call", "Mcp-Name": "create_note" },
      body: mcpBody("tools/call", {
        name: "create_note",
        arguments: { id: "list-test-note", text: "Listed resource note." },
      }),
    });

    const res = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "resources/list" },
      body: mcpBody("resources/list", {}),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      result?: { resources?: Array<{ uri: string }> };
    };
    const resources = data.result?.resources ?? [];
    expect(resources.some((r) => r.uri.startsWith("note://"))).toBe(true);
  });

  it("prompts/list includes summarize_notes", async () => {
    const res = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "prompts/list" },
      body: mcpBody("prompts/list", {}),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      result?: { prompts?: Array<{ name: string }> };
    };
    const prompts = data.result?.prompts ?? [];
    expect(prompts.some((p) => p.name === "summarize_notes")).toBe(true);
  });

  it("prompts/get returns messages with the topic filled in", async () => {
    const res = await SELF.fetch("http://localhost/mcp", {
      method: "POST",
      headers: { ...MCP_HEADERS, "Mcp-Method": "prompts/get", "Mcp-Name": "summarize_notes" },
      body: mcpBody("prompts/get", { name: "summarize_notes", arguments: { topic: "Karachi Foods" } }),
    });
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      result?: { messages?: Array<{ content: { text: string } }> };
    };
    const text = data.result?.messages?.[0]?.content?.text ?? "";
    expect(text).toContain("Karachi Foods");
  });
});
