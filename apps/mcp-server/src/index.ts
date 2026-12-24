#!/usr/bin/env node
// DevReview MCP Server (estado mínimo): stdio + uma tool com dados mockados.
// stdout é reservado ao protocolo. Logs vão para stderr.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { DEMO_TEAM_ID, rules } from "./mocks/data.js";

const server = new McpServer({ name: "devreview-mcp", version: "1.0.0" });

server.registerTool(
  "get_team_review_rules",
  {
    title: "Get Team Review Rules",
    description:
      "Retrieves active code review rules for a team. Use when reviewing a PR to know the team's standards." +
      "Use this when reviewing a PR to know what standards the team enforces." +
      "Return rules grouped by category and severity.",
    inputSchema: {
      team_id: z.string().uuid().describe("UUID of the team (from the teams table)"),
      category: z.enum(['style', 'architecture', 'security', 'performance']).optional(),
    },
    annotations: { readOnlyHint: true },
  },
  async ({ team_id }) => {
    if (team_id !== DEMO_TEAM_ID) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Time não encontrado: ${team_id}. Nesta fase só existe o time demo (${DEMO_TEAM_ID}).`,
          },
        ],
      };
    }
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(rules.filter((r) => r.active), null, 2),
        },
      ],
    };
  },
);

async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
  console.error("[devreview-mcp] servidor iniciado (stdio, dados mockados)");
}

main().catch((err) => {
  console.error(`[devreview-mcp] erro fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
