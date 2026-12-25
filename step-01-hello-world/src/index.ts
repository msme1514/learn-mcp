import { createMcpHandler } from "agents/mcp/server";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

interface Env {}

// Handler is created once at module level; the factory runs fresh on every request.
// Nothing request-specific may live at module scope.
const mcpHandler = createMcpHandler((_ctx) => {
  const server = new McpServer({ name: "stockroom-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      description:
        "Greet a person by name with a friendly message. " +
        "Use this tool when the user asks to say hello to someone or wants a personalised greeting.",
      inputSchema: z.object({
        name: z.string().min(1).describe("The name of the person to greet"),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ name }) => ({
      content: [{ type: "text" as const, text: `Hello, ${name}! Welcome to Stockroom.` }],
    })
  );

  server.registerTool(
    "get_time",
    {
      description:
        "Return the current date and time, optionally in a specific timezone. " +
        "Use this tool when the user asks what time it is or wants the time in a named city or region.",
      inputSchema: z.object({
        timezone: z
          .string()
          .optional()
          .describe(
            "IANA timezone name, e.g. 'Asia/Karachi' or 'America/New_York'. Defaults to UTC when omitted."
          ),
      }),
      annotations: { readOnlyHint: true },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      try {
        const formatted = new Date().toLocaleString("en-US", {
          timeZone: tz,
          dateStyle: "long",
          timeStyle: "long",
        });
        return { content: [{ type: "text" as const, text: `Current time in ${tz}: ${formatted}` }] };
      } catch {
        return {
          content: [
            {
              type: "text" as const,
              text: `Unknown timezone "${tz}". Use an IANA name such as "Asia/Karachi".`,
            },
          ],
        };
      }
    }
  );

  return server;
// Step 01 has no auth — allow any origin so the MCP Inspector and test runner can reach the server.
}, { allowedOriginHostnames: "*" });

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Response | Promise<Response> {
    return mcpHandler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
