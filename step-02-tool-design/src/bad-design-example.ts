// This file exists only as a teaching comparison. It is NOT imported anywhere.
// It shows the same "get a note" tool designed badly vs well.

import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// ─── BAD DESIGN ─────────────────────────────────────────────────────────────
// Problems:
// 1. Vague name ("do_stuff") — the model can't match it to the user's words
// 2. Vague description — no hint of when to use it or what it does
// 3. Loose schema (any string) — wrong values reach the handler at runtime
// 4. No annotations — the host treats it like any other tool (no confirmation)
// 5. Opaque error — the model can't recover; it just tells the user "error"
export function registerBadTool(server: McpServer, env: { NOTES: KVNamespace }): void {
  server.registerTool(
    "do_stuff",
    {
      description: "Does stuff with notes.",
      inputSchema: z.object({
        thing: z.string().describe("some value"),
      }),
    },
    async ({ thing }) => {
      const val = await env.NOTES.get(`note:${thing}`);
      if (!val) return { content: [{ type: "text" as const, text: "error" }] };
      return { content: [{ type: "text" as const, text: val }] };
    }
  );
}

// ─── GOOD DESIGN ─────────────────────────────────────────────────────────────
// Fixed:
// 1. Clear name ("get_note") — matches words users say ("get", "read", "note")
// 2. Description says WHEN to use it and what to call first (list_notes)
// 3. Tight schema — ID is validated with a regex; bad values rejected early
// 4. readOnlyHint: true — host knows this is safe; no confirmation needed
// 5. Recoverable error — tells the model what happened and what to do next
export function registerGoodTool(server: McpServer, env: { NOTES: KVNamespace }): void {
  server.registerTool(
    "get_note",
    {
      description:
        "Read the full text of a single account note by its ID. " +
        "Use this tool when the user asks to read, view or open a specific note. " +
        "Use list_notes first if you don't yet have the note ID.",
      inputSchema: z.object({
        id: z
          .string()
          .min(1)
          .max(64)
          .regex(/^[a-zA-Z0-9_-]+$/)
          .describe("The note ID returned by list_notes or create_note."),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const raw = await env.NOTES.get(`note:${id}`);
      if (raw === null) {
        return {
          content: [
            {
              type: "text" as const,
              text: `No note found with ID "${id}". Use list_notes to see the IDs of existing notes.`,
            },
          ],
          isError: true,
        };
      }
      const note = JSON.parse(raw) as { id: string; text: string; createdAt: string };
      return {
        content: [{ type: "text" as const, text: `Note ${note.id}:\n${note.text}` }],
        structuredContent: note,
      };
    }
  );
}
