import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { supabase } from "../db/supabase.js";

export function registerReviewHistoryTools(server: McpServer) {
  server.registerTool(
    "save_review_history",
    {
      title: "Save Review History",
      description:
        "Registra o resultado e métricas de um code review na tabela review_history do Supabase. " +
        "Deve ser executada automaticamente ao concluir o review de uma Pull Request.",
      inputSchema: {
        team_id: z
          .string()
          .uuid()
          .describe("UUID do time (da tabela teams)"),
        pr_url: z
          .string()
          .url()
          .describe("URL completa do Pull Request (ex: https://github.com/alura/devreview/pull/142)"),
        pr_number: z
          .number()
          .int()
          .optional()
          .describe("Número do Pull Request. Se omitido, será extraído automaticamente da pr_url."),
        repo: z
          .string()
          .optional()
          .describe("Nome do repositório no formato owner/repo (ex: alura/devreview). Se omitido, será extraído da pr_url."),
        review_summary: z
          .string()
          .describe("Resumo executivo do review com os principais achados, violações e veredito final."),
        issues_found: z
          .number()
          .int()
          .min(0)
          .default(0)
          .describe("Quantidade total de issues/problemas encontrados no review (violações de regras, erros, tentativas de injeção)."),
      },
    },
    async ({ team_id, pr_url, pr_number, repo, review_summary, issues_found }) => {
      let finalRepo = repo;
      let finalPrNumber = pr_number;

      if (!finalRepo || finalPrNumber === undefined) {
        const githubMatch = pr_url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/i);
        if (githubMatch) {
          finalRepo ??= `${githubMatch[1]}/${githubMatch[2]}`;
          finalPrNumber ??= parseInt(githubMatch[3], 10);
        }
      }

      if (!finalRepo) {
        throw new Error(
          "Não foi possível identificar o repositório ('repo'). Forneça o campo repo explicitamente ou forneça uma URL padrão do GitHub."
        );
      }
      if (finalPrNumber === undefined || isNaN(finalPrNumber)) {
        throw new Error(
          "Não foi possível identificar o número do PR ('pr_number'). Forneça o campo pr_number explicitamente ou forneça uma URL padrão do GitHub."
        );
      }

      const { data, error } = await supabase
        .from("review_history")
        .insert({
          team_id,
          pr_url,
          pr_number: finalPrNumber,
          repo: finalRepo,
          review_summary,
          issues_found: issues_found ?? 0,
          reviewed_at: new Date().toISOString(),
        })
        .select("id, team_id, pr_url, pr_number, repo, review_summary, issues_found, reviewed_at")
        .single();

      if (error) {
        throw new Error(`Falha ao registrar histórico de review no Supabase: ${error.message}`);
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Histórico de review registrado com sucesso no banco de dados.",
              record: data,
            }),
          },
        ],
      };
    }
  );
}
