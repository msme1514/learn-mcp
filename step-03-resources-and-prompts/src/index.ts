import { createMcpHandler } from "agents/mcp/server";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import { z } from "zod";

const KEY_PREFIX = "note:";

interface Env {
  NOTES: KVNamespace;
}

type Note = { id: string; text: string; createdAt: string };

function noteKey(id: string): string {
  return `${KEY_PREFIX}${id}`;
}

// Lazy-init handler (see step-02 for the reason: agents SDK discards env).
let _handler: ReturnType<typeof createMcpHandler> | null = null;

function getHandler(env: Env): ReturnType<typeof createMcpHandler> {
  if (_handler) return _handler;

  _handler = createMcpHandler(
    (_ctx) => {
      const server = new McpServer({ name: "stockroom-step-03", version: "0.3.0" });

      // ═══════════════════════════════════════════════════════════════════════
      // RESOURCES  — The app or user attaches these; the model doesn't choose.
      // ═══════════════════════════════════════════════════════════════════════

      // Resource template: note://{id}
      // Clients list these via resources/list; they read one via resources/read.
      const noteTemplate = new ResourceTemplate("note://{id}", {
        list: async () => {
          const kvList = await env.NOTES.list({ prefix: KEY_PREFIX });
          return {
            resources: kvList.keys.map((k) => ({
              uri: `note://${k.name.slice(KEY_PREFIX.length)}`,
              name: k.name.slice(KEY_PREFIX.length),
              description: ((k.metadata as Record<string, string> | null)?.preview) ?? "",
              mimeType: "text/plain",
            })),
          };
        },
      });

      server.registerResource(
        "Account note",
        noteTemplate,
        { description: "A sales rep account note, identified by its ID.", mimeType: "text/plain" },
        async (uri, variables) => {
          const id = variables["id"] as string;
          const raw = await env.NOTES.get(noteKey(id));
          if (raw === null) {
            throw new Error(`Note "${id}" not found. Use list_notes to see existing note IDs.`);
          }
          const note = JSON.parse(raw) as Note;
          return {
            contents: [{ uri: uri.href, text: note.text, mimeType: "text/plain" }],
          };
        }
      );

      // ═══════════════════════════════════════════════════════════════════════
      // PROMPTS  — The user picks these (e.g. from a slash menu).
      // Note: prompts are rarely used today. Step 10 shows the modern approach:
      // skills served over MCP, which the model loads when the task needs them.
      // ═══════════════════════════════════════════════════════════════════════

      server.registerPrompt(
        "summarize_notes",
        {
          description:
            "Prepare a concise summary of recent account notes. " +
            "The model uses the notes tools to read them and writes the summary.",
          argsSchema: z.object({
            topic: z
              .string()
              .optional()
              .describe("Optional account name or topic to focus on, e.g. 'Karachi Foods'."),
          }),
        },
        ({ topic }) => ({
          messages: [
            {
              role: "user" as const,
              content: {
                type: "text" as const,
                text:
                  `Please use the list_notes tool to fetch all account notes` +
                  (topic ? ` related to "${topic}"` : "") +
                  `, then write a concise summary: key points, follow-up actions and any deadlines.`,
              },
            },
          ],
        })
      );

      // ═══════════════════════════════════════════════════════════════════════
      // TOOLS  — The model chooses these.
      // ═══════════════════════════════════════════════════════════════════════

      server.registerTool(
        "list_notes",
        {
          description:
            "List all account notes for a sales rep. Returns note IDs and a short preview. " +
            "Use this tool when the user wants to see, browse or review their notes. " +
            "Call get_note with a specific ID to read the full text of one note.",
          inputSchema: z.object({
            limit: z
              .number()
              .int()
              .min(1)
              .max(100)
              .default(20)
              .describe("Maximum number of notes to return (1–100). Default 20."),
          }),
          annotations: { readOnlyHint: true, openWorldHint: false },
        },
        async ({ limit }) => {
          const list = await env.NOTES.list({ prefix: KEY_PREFIX, limit });
          const previews = list.keys.map((k) => ({
            id: k.name.slice(KEY_PREFIX.length),
            preview: ((k.metadata as Record<string, string> | null)?.preview) ?? "",
          }));
          return {
            content: [
              {
                type: "text" as const,
                text:
                  previews.length === 0
                    ? "No notes yet."
                    : `${previews.length} note(s):\n` +
                      previews.map((n) => `• ${n.id}: ${n.preview}`).join("\n"),
              },
            ],
            structuredContent: { notes: previews, total: previews.length },
          };
        }
      );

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
              .regex(
                /^[a-zA-Z0-9_-]+$/,
                "ID must contain only letters, digits, hyphens and underscores"
              )
              .describe("The note ID returned by list_notes or create_note."),
          }),
          annotations: { readOnlyHint: true, openWorldHint: false },
        },
        async ({ id }) => {
          const raw = await env.NOTES.get(noteKey(id));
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
          const note = JSON.parse(raw) as Note;
          return {
            content: [{ type: "text" as const, text: `Note ${note.id}:\n${note.text}` }],
            structuredContent: note,
          };
        }
      );

      server.registerTool(
        "create_note",
        {
          description:
            "Create a new account note for a sales rep. " +
            "Use this tool when the user wants to add, save or record a note. " +
            "Returns the new note ID so you can reference it later.",
          inputSchema: z.object({
            id: z
              .string()
              .min(1)
              .max(64)
              .regex(
                /^[a-zA-Z0-9_-]+$/,
                "ID must contain only letters, digits, hyphens and underscores"
              )
              .describe(
                "A short, unique identifier for this note (letters, digits, hyphens, underscores). " +
                  "Example: 'karachi-foods-2026-12-26'."
              ),
            text: z.string().min(1).max(2000).describe("The note text. Maximum 2000 characters."),
          }),
          annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
        },
        async ({ id, text }) => {
          const existing = await env.NOTES.get(noteKey(id));
          if (existing !== null) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `A note with ID "${id}" already exists. Choose a different ID or delete the existing note first.`,
                },
              ],
              isError: true,
            };
          }
          const note: Note = { id, text, createdAt: new Date().toISOString() };
          const preview = text.length > 60 ? text.slice(0, 57) + "…" : text;
          await env.NOTES.put(noteKey(id), JSON.stringify(note), {
            metadata: { preview },
          });
          // Notify clients with an open subscriptions/listen stream that the
          // resource list has changed. Only reaches clients on the same isolate;
          // fine for step 03 (step 11 adds Durable Objects for cross-isolate state).
          _handler?.notify.resourcesChanged();
          return {
            content: [{ type: "text" as const, text: `Note "${id}" created.` }],
            structuredContent: note,
          };
        }
      );

      server.registerTool(
        "delete_note",
        {
          description:
            "Permanently delete an account note by its ID. This cannot be undone. " +
            "Use this tool only when the user explicitly asks to delete or remove a note. " +
            "Confirm the note ID with list_notes or get_note before deleting.",
          inputSchema: z.object({
            id: z
              .string()
              .min(1)
              .max(64)
              .regex(
                /^[a-zA-Z0-9_-]+$/,
                "ID must contain only letters, digits, hyphens and underscores"
              )
              .describe("The ID of the note to permanently delete."),
          }),
          annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true },
        },
        async ({ id }) => {
          const existing = await env.NOTES.get(noteKey(id));
          if (existing === null) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `No note found with ID "${id}". Use list_notes to see existing note IDs.`,
                },
              ],
              isError: true,
            };
          }
          await env.NOTES.delete(noteKey(id));
          _handler?.notify.resourcesChanged();
          return {
            content: [{ type: "text" as const, text: `Note "${id}" deleted.` }],
            structuredContent: { deleted: id },
          };
        }
      );

      return server;
    },
    { allowedOriginHostnames: "*" }
  );

  return _handler;
}

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> {
    return getHandler(env)(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
