# Step 02: Designing Good Tools — NOTES

## Live server URL
https://learn-mcp-step-02.mmus1514.workers.dev/mcp

## How to run, test and deploy

```bash
npm install
npm run typecheck   # generates .cloudflare/types then runs tsc
npm run dev         # cf dev → http://localhost:8787
npm test            # vitest against local Miniflare Workers runtime
npm run deploy      # cf deploy
```

## Why KV, not Worker memory

Workers KV is a global key-value store every isolate of your Worker can read.
Cloudflare may run many copies of the Worker in parallel (different isolates,
different machines). Notes stored in a module-level `Map` would vanish for any
request answered by a different isolate. KV is eventually consistent (up to ~1 min
propagation between regions), which is fine for account notes.

## env access in createMcpHandler

The agents SDK's `createStatelessMcpHandler` callable discards the `env` argument
(`_env` in the source). To access KV bindings inside the factory, we use lazy
init: `getHandler(env)` creates the handler once per Worker isolate (the first
call to `fetch`), capturing `env` via closure. All requests in the same isolate
share the same `env` object, so this is safe.

## Good vs bad tool design comparison

See `src/bad-design-example.ts`. Key differences:

| Dimension | Bad (`do_stuff`) | Good (`get_note`) |
|---|---|---|
| Name | Vague — model can't match it to user words | Clear — matches "get", "read", "note" |
| Description | "Does stuff with notes." | Explains when to use it and what to call first |
| Schema | `any string` | Regex-validated ID, 1–64 chars |
| Annotations | None | `readOnlyHint: true` — host knows it's safe |
| Error | Returns "error" | Recoverable: says what happened, what to do next |

## Five tool-selection test prompts

Try these in Claude/ChatGPT without naming any tool:

1. *"Show me all my notes."* → should call `list_notes`
2. *"Save a note: called Lahore Traders, wants delivery by Jan 5."* → `create_note`
3. *"Read the note with ID karachi-foods-demo."* → `get_note`
4. *"Remove the karachi-foods-demo note."* → `delete_note`
5. *"What notes do I have from last week?"* → `list_notes`

## Practice question answers
<!-- Fill in after answering: 1 B, 2 A, 3 C, 4 D, 5 A, 6 B, 7 D, 8 A, 9 C, 10 D, 11 A, 12 C, 13 D, 14 C, 15 B -->

## Reflection

- **What I learned:** Tool design IS the interface of an MCP server — the model never reads the code, only names, descriptions and schemas. `readOnlyHint` and `destructiveHint` let hosts decide confirmation behaviour. KV is the right store for data that must survive across Worker isolates; module-level memory is wrong for a deployed server. The `cf/config` `bindings.kv({ id })` syntax is the typed way to declare KV in `cloudflare.config.ts`.
- **What was hard:** The agents SDK silently discards `env` in the factory, so accessing KV from tool handlers requires a lazy-init closure pattern. The `compatibilityDate` must not exceed the installed workerd version or Miniflare rejects it.
- **What I will learn next on my own:** How `structuredContent` is used by MCP Apps widgets in step 9, and how paginated results (cursor-based) work for large note lists.
