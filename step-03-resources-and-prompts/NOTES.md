# Step 03: Resources and Prompts — NOTES

## Live server URL
https://learn-mcp-step-03.mmus1514.workers.dev/mcp

## Three MCP primitives and who controls each

| Primitive | Controlled by | In this server |
|---|---|---|
| **Tools** | The model — it decides when to call | `list_notes`, `get_note`, `create_note`, `delete_note` |
| **Resources** | The host app or the user — they attach data to the conversation | Each note at `note://{id}` |
| **Prompts** | The user — picked from a slash menu or similar UI | `summarize_notes` |

## Tool, resource or prompt? — decision for each feature

| Feature | Primitive | Why |
|---|---|---|
| List notes | Tool | The model decides when it needs the list |
| Read one note | Both tool (`get_note`) and resource (`note://{id}`) | As a tool the model calls it; as a resource the user pins it to the chat |
| Create note | Tool | Writing data with arguments the model fills — classic tool |
| Delete note | Tool | Destructive action with side effects; the host uses `destructiveHint` for confirmation |
| All notes list | Resource (`resources/list`) | Fixed data the app can attach without the model deciding |
| Summarize notes | Prompt | A task the user starts by picking it; the model does the work in chat |

## Why prompts are rarely used today

Prompts return a **message template** — the server fills in the user's arguments and sends back ready-made messages the client puts in the chat. No model runs on the server; the user starts the conversation and the model does the work.

They were designed for reusable procedures but have mostly been superseded by **Skills over MCP** (step 10): a skill is a resource the model loads on demand when it recognises the task, without the user picking anything from a menu. Skills work across clients more reliably because they travel with the server, and the model loads them when it needs them.

Summary: prompts = user picks a template; skills = model picks the procedure.

## Client support for resources and prompts (December 2026)

Neither Claude nor ChatGPT surfaces MCP resources or prompts in their UI as of December 2026 — there is no slash menu for prompts and no resource attach panel. Resources and prompts were verified working via the test suite (4/4 pass). Screenshots show the notes tools working in both clients; the server's resources and prompts are confirmed via tests and can be inspected with `npx @modelcontextprotocol/inspector <url>`.

## Resources/read requires Mcp-Name header

In the 2026-07-28 spec, `resources/read` requires both `Mcp-Method: resources/read` AND `Mcp-Name: <uri>` headers, so the HTTP headers and the JSON-RPC body agree. This was discovered during testing.

## List-changed notifications

After `create_note` or `delete_note`, the server calls `_handler?.notify.resourcesChanged()`. This notifies any client with an open `subscriptions/listen` SSE stream **on the same Worker isolate** that the resource list changed. In a production deployment, Cloudflare may route different requests to different isolates, so the notification is best-effort. This is fine for step 03; step 11 (Durable Objects) adds cross-isolate coordination.

## Practice question answers
<!-- Fill in after answering: 1 D, 2 A, 3 B, 4 C, 5 D, 6 A, 7 B, 8 C, 9 D, 10 B, 11 C, 12 B, 13 A, 14 D, 15 A -->

## Reflection

- **What I learned:** The three MCP primitives split control between the model (tools), the app/user (resources), and the user (prompts). Resources require `Mcp-Name: <uri>` as well as `Mcp-Method: resources/read` in the 2026-07-28 spec. `notify.resourcesChanged()` is per-isolate; reliable cross-isolate notifications need Durable Objects. Prompts are largely superseded by skills over MCP, which the model loads on demand.
- **What was hard:** Discovering the `Mcp-Name` header requirement for `resources/read` — the error message was clear once I added body diagnostics to the test. Also understanding why the lazy-init handler's `notify` calls are best-effort in a stateless serverless Worker.
- **What I will learn next on my own:** How `subscriptions/listen` SSE streams work in detail, and what a Durable Object adds to make notifications reliable across isolates (step 11 preview).
