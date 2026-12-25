#!/usr/bin/env node
// DevReview MCP Server (estado mínimo): stdio + uma tool com dados mockados.
// stdout é reservado ao protocolo. Logs vão para stderr.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerReviewRulesTools } from './tools/review_rules.js';
import { registerAdrTools } from './tools/adrs.js';
import { registerMetricsTools } from './tools/metrics.js';

const server = new McpServer({ name: "devreview-mcp", version: "1.0.0" });

registerReviewRulesTools(server);
registerAdrTools(server);
registerMetricsTools(server);

async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
  console.error("[devreview-mcp] servidor iniciado (stdio, dados mockados)");
}

main().catch((err) => {
  console.error(`[devreview-mcp] erro fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
