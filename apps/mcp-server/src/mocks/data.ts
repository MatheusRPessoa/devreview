// Mocks que espelham supabase/seed.sql e os tipos de apps/web/src/types/index.ts.
// Se o seed mudar, atualize este arquivo.

export type RuleSeverity = "error" | "warning" | "info";
export type RuleCategory = "style" | "architecture" | "security" | "performance";
export type AdrStatus = "proposed" | "accepted" | "deprecated";

export interface ReviewRule {
  id: string;
  category: RuleCategory;
  rule: string;
  severity: RuleSeverity;
  active: boolean;
}

export interface ReviewHistory {
  id: string;
  pr_url: string;
  pr_number: number;
  repo: string;
  review_summary: string;
  issues_found: number;
  reviewed_at: string;
}

export interface Adr {
  id: string;
  title: string;
  context: string;
  decision: string;
  status: AdrStatus;
  created_at: string;
}

/** Único time existente nos mocks (mesmo ID do supabase/seed.sql). */
export const DEMO_TEAM_ID = "11111111-1111-1111-1111-111111111111";

const uuid = (prefix: string, n: number): string =>
  `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const rules: ReviewRule[] = [
  { category: "security", severity: "error", active: true, rule: "Nunca expor chaves de API ou tokens em código-fonte" },
  { category: "architecture", severity: "error", active: true, rule: "Separar lógica de negócio da camada de apresentação" },
  { category: "performance", severity: "warning", active: true, rule: "Evitar renderizações desnecessárias em componentes React" },
  { category: "style", severity: "warning", active: true, rule: "Usar nomenclatura camelCase para variáveis e funções" },
  { category: "architecture", severity: "warning", active: false, rule: "Evitar dependências circulares entre módulos" },
  { category: "style", severity: "info", active: true, rule: "Documentar funções públicas com JSDoc" },
  { category: "performance", severity: "info", active: true, rule: "Utilizar lazy loading para rotas secundárias" },
  { category: "security", severity: "warning", active: true, rule: "Validar e sanitizar todos os inputs do usuário" },
].map((r, i) => ({ id: uuid("aaaaaaaa", i + 1), ...r }) as ReviewRule);

export const history: ReviewHistory[] = [
  { pr_url: "https://github.com/alura/devreview/pull/142", pr_number: 142, repo: "alura/devreview", issues_found: 5, reviewed_at: "2026-03-15T14:32:00Z", review_summary: "Exposição de variável de ambiente no bundle de produção detectada." },
  { pr_url: "https://github.com/alura/devreview/pull/139", pr_number: 139, repo: "alura/devreview", issues_found: 2, reviewed_at: "2026-03-14T10:10:00Z", review_summary: "Lógica de negócio misturada com componente de UI." },
  { pr_url: "https://github.com/alura/platform/pull/137", pr_number: 137, repo: "alura/platform", issues_found: 0, reviewed_at: "2026-03-13T09:00:00Z", review_summary: "Nenhum problema encontrado. PR aprovado sem ressalvas." },
  { pr_url: "https://github.com/alura/platform/pull/201", pr_number: 201, repo: "alura/platform", issues_found: 8, reviewed_at: "2026-03-12T16:45:00Z", review_summary: "Múltiplas violações de arquitetura e padrões de nomenclatura." },
  { pr_url: "https://github.com/alura/mobile-app/pull/88", pr_number: 88, repo: "alura/mobile-app", issues_found: 1, reviewed_at: "2026-03-11T11:20:00Z", review_summary: "Input sem validação adequada no formulário de cadastro." },
  { pr_url: "https://github.com/alura/mobile-app/pull/55", pr_number: 55, repo: "alura/mobile-app", issues_found: 3, reviewed_at: "2026-03-10T08:05:00Z", review_summary: "Componentes sem uso de memo causando re-renders em lista." },
].map((h, i) => ({ id: uuid("bbbbbbbb", i + 1), ...h }));

export const adrs: Adr[] = [
  { title: "Adoção de Redux Toolkit para gerenciamento de estado", context: "O projeto cresceu e o estado local ficou difícil de manter entre múltiplas páginas. Avaliamos Context API, Zustand e Redux Toolkit.", decision: "Usar Redux Toolkit como solução padrão de estado global, com slices organizados por domínio de negócio.", status: "accepted", created_at: "2026-01-10T00:00:00Z" },
  { title: "Uso de TailwindCSS como framework de estilo", context: "Avaliamos Styled Components, CSS Modules e Tailwind. Velocidade de desenvolvimento, consistência e tamanho do bundle foram os critérios principais.", decision: "Adotar TailwindCSS com tema escuro customizado baseado em gray-950, complementado por shadcn/ui para componentes de interface.", status: "accepted", created_at: "2026-01-18T00:00:00Z" },
  { title: "Estratégia de cache para resultados de review", context: "Reviews repetidos do mesmo PR geram custo desnecessário de tokens de LLM e aumentam o tempo de espera do usuário.", decision: "Proposta em discussão: usar hash do diff como chave de cache no Supabase por 24h, invalidando ao detectar novos commits.", status: "proposed", created_at: "2026-02-05T00:00:00Z" },
  { title: "Autenticação via JWT customizado", context: "Implementação inicial usava JWT próprio antes da integração com Supabase Auth. Gerava overhead de manutenção.", decision: "Substituído por Supabase Auth. Esta ADR está obsoleta e mantida apenas como registro histórico.", status: "deprecated", created_at: "2025-11-20T00:00:00Z" },
  { title: "Monorepo com npm workspaces", context: "Backend (MCP server) e frontend precisam compartilhar tipos TypeScript e evitar desincronização de interfaces.", decision: "Usar npm workspaces com packages separados: apps/web para frontend e apps/mcp-server para o servidor MCP customizado.", status: "accepted", created_at: "2026-02-22T00:00:00Z" },
].map((a, i) => ({ id: uuid("cccccccc", i + 1), ...a }) as Adr);
