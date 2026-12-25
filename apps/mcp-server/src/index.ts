#!/usr/bin/env node
// DevReview MCP Server: stdio + tools conectadas ao Supabase.
// stdout é estritamente reservado ao protocolo JSON-RPC.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerReviewRulesTools } from './tools/review_rules.js';
import { registerAdrTools } from './tools/adrs.js';
import { registerMetricsTools } from './tools/metrics.js';

const server = new McpServer({ name: "devreview-mcp", version: "1.0.0" });

registerReviewRulesTools(server);
registerAdrTools(server);
registerMetricsTools(server);

const transport = new StdioServerTransport();
await server.connect(transport);

const shutdown = async () => {
  await server.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
