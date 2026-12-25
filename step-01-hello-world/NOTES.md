# Step 01: Hello World — NOTES

## Live server URL
https://learn-mcp-step-01.mmus1514.workers.dev/mcp

## How to run, test and deploy

```bash
# Install dependencies
npm install

# Generate Worker types (run once, and after any binding changes)
npm run typecheck     # runs: npx cf workers types && tsc

# Start local dev server (Cloudflare Workers runtime)
npm run dev           # runs: npx cf dev  →  http://localhost:8787

# Test with MCP Inspector
npx @modelcontextprotocol/inspector http://localhost:8787/mcp

# Run the stateless-concurrency test
npm test

# Deploy to Cloudflare
npm run deploy        # runs: npx cf deploy
```

## 2026-07-28 spec protocol notes

The MCP server uses the **2026-07-28 Streamable HTTP transport**. Key differences from older tutorials:
- No `initialize` handshake — each request is self-contained.
- POST to `/mcp` with these required HTTP headers:
  - `MCP-Protocol-Version: 2026-07-28`
  - `Mcp-Method: <json-rpc-method>` (e.g. `tools/call`)
  - `Mcp-Name: <tool-name>` (for `tools/call`)
  - `Host: <hostname>`
- Params must include `_meta` with `io.modelcontextprotocol/protocolVersion` and `io.modelcontextprotocol/clientCapabilities`.

## Practice question answers
<!-- Fill in after answering: 1 B, 2 D, 3 A, 4 C, 5 A, 6 C, 7 B, 8 D, 9 B, 10 C, 11 D, 12 C, 13 A, 14 A, 15 D -->

## Reflection

- **What I learned:** The 2026-07-28 MCP spec is strict — every request needs `Host`, `MCP-Protocol-Version`, `Mcp-Method`, `Mcp-Name` HTTP headers AND a `_meta` envelope in the JSON-RPC params. `createMcpHandler` from `agents/mcp/server` returns a `StatelessMcpHandler` callable as a Cloudflare Workers `fetch` handler directly. The `McpServer` from `@modelcontextprotocol/server` v2 uses `registerTool()` (not `tool()`). TypeScript types are generated fresh by `cf workers types` into `.cloudflare/types/`.
- **What was hard:** Discovering the exact 2026-07-28 request format required by the handler — missing `Host`, `_meta`, `Mcp-Method`, and `Mcp-Name` each produce distinct 400/403 errors that pointed to the fix.
- **What I will learn next on my own:** How the MCP Inspector constructs conformant 2026-07-28 requests, and what `_meta.io.modelcontextprotocol/clientCapabilities` should contain for a Claude client.
