# PRD: DevReview

> Documento escrito para ser lido por um agente de IA e por pessoas.
> Tudo marcado como **[EXISTE]** foi verificado no repositório. Tudo marcado como **[A CONSTRUIR]** é escopo novo.
> Itens marcados como **[HIPÓTESE]** não estão no repositório e precisam de confirmação antes de virar código.

## 1. Resumo

DevReview é uma ferramenta de code review assistida por IA. Um time cadastra suas regras de review, registra decisões de arquitetura (ADRs) e consulta o histórico de PRs revisados. Um MCP server expõe esses dados a um agent de IA, para que ele revise PRs usando as regras e o contexto reais do time.

**Escopo desta fase:** este PRD não cobre o desenvolvimento completo do MCP server. O objetivo é ter o **estado mínimo** do server (stdio, dados mockados locais) e, a partir dele, deixar o **MCP Inspector (interface web) totalmente funcional**, para explorar os conceitos do MCP (tools, schemas, chamadas e histórico de mensagens). A integração real com o Supabase fica para uma fase futura.

Origem: projeto base do "Curso 5: MCP, Conectando o Agent ao Mundo Real".

## 2. Problema

- Regras de review ficam espalhadas em wikis e na cabeça das pessoas. Um agent de IA sem acesso a elas revisa de forma genérica.
- Decisões de arquitetura (ADRs) não chegam ao momento do review.
- Reviews repetidos do mesmo PR gastam tokens de LLM e tempo (motivação da ADR "Estratégia de cache", status `proposed`).

## 3. Objetivos

1. Dar ao time um lugar único para regras, ADRs e histórico de reviews. **[EXISTE: frontend de leitura]**
2. Ter um MCP server mínimo, via stdio, com uma tool e dados mockados. **[A CONSTRUIR]**
3. Ter o MCP Inspector configurado e funcional na web, conectado ao server via stdio, para explorar os conceitos do MCP. **[A CONSTRUIR]**
4. Implementar autenticação via OAuth (GitHub/Google) com Supabase Auth e controle de acesso por time (RLS). **[A CONSTRUIR]**
5. (Fase futura) Ligar o server ao Supabase e permitir que o agent registre reviews no histórico. **[FORA DESTA FASE]**

### Fora do escopo

- Autenticação por e-mail/senha tradicional ou credenciais customizadas (uso exclusivo de OAuth via Supabase Auth).
- Gestão complexa de permissões avançadas / RBAC granular (membro vs admin) nesta fase.
- Integração direta com a API do GitHub (buscar diff do PR). **[HIPÓTESE: fica a cargo do agent ou de fase futura]**
- Deploy em produção.
- Desenvolvimento completo do MCP server: acesso ao Supabase, persistência real, `SUPABASE_SERVICE_KEY`, transporte HTTP/SSE.

## 4. Usuários

| Persona | Necessidade |
|---|---|
| Pessoa desenvolvedora do time | Autenticar via OAuth (GitHub), ver regras ativas, ADRs e histórico de reviews antes de abrir ou revisar um PR |
| Tech lead | Manter as regras e ADRs do seu time com controle de acesso seguro |
| Agent de IA (via MCP) | Ler regras ativas e ADRs aceitos, e gravar o resultado do review (nesta fase, sobre dados mockados) |
| Pessoa estudando MCP | Conectar o Inspector ao server e inspecionar e executar a tool na web |

## 5. Estado atual do repositório

Monorepo com npm workspaces.

```
devreview/
├── apps/web/          # Frontend React [EXISTE]
├── apps/mcp-server/   # MCP server mínimo com mocks [A CONSTRUIR: index.ts só tem comentários]
└── supabase/          # config.toml, migrations/00001_init_schema.sql, seed.sql [EXISTE]
```

### Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 18, TypeScript, Vite 5, TailwindCSS 3, shadcn/ui (Radix), Redux Toolkit, React Router 7, lucide-react, Supabase Auth (OAuth com fluxo PKCE) |
| MCP server | Node.js 20+, `@modelcontextprotocol/sdk`, `zod`, TypeScript. Dados mockados em memória. `@supabase/supabase-js` já está no `package.json`, mas não é usado nesta fase |
| Exploração do MCP | `@modelcontextprotocol/inspector` (UI web), conectado via stdio |
| Banco | Supabase local (PostgreSQL), via Docker, com Supabase Auth (GoTrue) e RLS |

### Frontend: rotas e comportamento

| Rota | Página | Estado |
|---|---|---|
| `/login` | Login com provedor OAuth (GitHub / Google) | [A CONSTRUIR] |
| `/` | Dashboard (`StatCard`s, regras) | [EXISTE] leitura (requer sessão OAuth [A CONSTRUIR]) |
| `/regras` | Regras de Review: tabela, filtros por categoria e severidade, modal de criar/editar | [EXISTE] leitura e filtros. O modal abre, mas os botões só fecham: **não grava no banco** (requer sessão OAuth [A CONSTRUIR]) |
| `/historico` | Histórico: tabela com filtro por repositório | [EXISTE] leitura (requer sessão OAuth [A CONSTRUIR]) |
| `/adrs` | ADRs: lista com filtro por status | [EXISTE] leitura (requer sessão OAuth [A CONSTRUIR]) |

Padrões do código:

- Cada domínio tem um slice em `store/slices/` com `createAsyncThunk` (`fetchRules`, `fetchHistory`, `fetchAdrs`) que lê do Supabase filtrando por `team_id`.
- `lib/supabase.ts` expõe `getSupabase()` e `isSupabaseConfigured`.
- `DataSourceBanner` avisa quando o Supabase não está configurado ou o fetch falha.
- Interface em português do Brasil, tema escuro (base `gray-950`).
- Alias de import `@/`.

### Modelo de dados

Tabelas existentes **[EXISTE]** e extensão para autenticação/times **[A CONSTRUIR]**:

Todas as tabelas têm `id uuid` (PK, `gen_random_uuid()`), `team_id` (FK para `teams`, `on delete cascade`) e `created_at`.

```sql
-- [EXISTE]
teams(id, name, created_at)

-- [A CONSTRUIR] Relação usuário-time para autorização e RLS
team_members(id, team_id, user_id, role, created_at)
  team_id references teams(id) on delete cascade
  user_id references auth.users(id) on delete cascade
  role in ('member', 'admin') default 'member'

-- [EXISTE]
review_rules(id, team_id, category, rule, severity, active, created_at)
  category in ('style','architecture','security','performance')
  severity in ('error','warning','info')
  active boolean default true

review_history(id, team_id, pr_url, pr_number int, repo, review_summary,
               issues_found int default 0, reviewed_at)

adrs(id, team_id, title, context, decision, status, created_at)
  status in ('proposed','accepted','deprecated') default 'proposed'
```

Seed: 1 time ("Frontend", id `11111111-1111-1111-1111-111111111111`), 8 regras (1 inativa), 6 reviews em 3 repositórios, 5 ADRs.

Observações de segurança e RLS:

- Atualmente não há RLS configurado nas migrations existentes (tratar como dev local transitório).
- Com o requisito de OAuth **[A CONSTRUIR]**, todas as tabelas devem ter Row Level Security (RLS) habilitado via migration, restringindo acesso aos dados do time no qual `team_members.user_id = auth.uid()`.
- Não há índices além das PKs.

## 6. Requisitos

### 6.1 MCP server mínimo + Inspector **[A CONSTRUIR]** (prioridade P0)
**Objetivo:** o menor server que torne o Inspector útil para explorar o protocolo. Não é o server final.

**Transporte:** stdio. O Inspector inicia o processo `node build/index.js` e fala com ele por stdin/stdout.

**Dados:** mocks locais em `apps/mcp-server/src/mocks/data.ts`, espelhando o seed e os tipos de `apps/web/src/types/index.ts`. Sem rede, sem Supabase, sem variáveis de ambiente obrigatórias. O mock representa um time só (o "Frontend" do seed, ID `11111111-1111-1111-1111-111111111111`).

**Tool única:**

| Tool | Título | Descrição | Entrada | Saída |
|---|---|---|---|---|
| `get_team_review_rules` | Get Team Review Rules | Retrieves active code review rules for a team. Use when reviewing a PR to know the team's standards. | `team_id` (UUID, obrigatório, "UUID of the team") | Regras ativas (JSON) |

Resources e prompts não são declarados: as abas Resources e Prompts do Inspector ficam desabilitadas.

**Configuração do Inspector**
- `npm -w apps/mcp-server run inspector` compila o server e abre a UI web, conectada por stdio (comando `node`, argumento `build/index.js`).
- `apps/mcp-server/mcp.inspector.json` define o servidor `devreview`, usado com `--config` e `--server`.
- O README documenta a URL local da UI e o token de sessão.

**Critérios de aceite:**
- [ ] `npm -w apps/mcp-server run build` compila sem erro.
- [ ] O Inspector abre, conecta ao server (status "Connected") e a aba Tools lista só `Get Team Review Rules`, com a descrição acima.
- [ ] O formulário da tool mostra o campo obrigatório `team_id` (placeholder/descrição "UUID of the team").
- [ ] Com o ID do time demo, a tool retorna as 7 regras ativas e não retorna a inativa ("Evitar dependências circulares entre módulos").
- [ ] Com outro UUID, retorna erro legível ("Time não encontrado"). Sem `team_id` ou com valor que não é UUID, a validação rejeita a chamada.
- [ ] Nada é escrito em `stdout` além do protocolo (logs vão para `stderr`).
- [ ] O server inicia sem Supabase rodando e sem arquivo `.env`.

### 6.2 Autenticação OAuth e Autorização (RLS) **[A CONSTRUIR]** (prioridade P1)

**Objetivo:** Prover login seguro sem senha via OAuth (foco em GitHub OAuth, coerente com o perfil de desenvolvedores e repositórios de código, e suporte a Google) utilizando Supabase Auth, associando o usuário a um time e protegendo as tabelas com RLS.

**Provedores:**
- **GitHub OAuth (Primário):** Permite login com conta do GitHub.
- **Google OAuth (Opcional):** Suporte configurável via Supabase Auth.

**Fluxo de autenticação no Frontend:**
- Uso do cliente `@supabase/supabase-js` com fluxo PKCE: `supabase.auth.signInWithOAuth({ provider: 'github', options: { redirectTo: ... } })`.
- Tela ou modal de Login (`/login`) exibida para usuários não autenticados.
- Rotas protegidas: redirecionamento para `/login` caso o usuário tente acessar `/`, `/regras`, `/historico` ou `/adrs` deslogado.
- Header com estado do usuário: exibe avatar, nome/login e ação de logout (`supabase.auth.signOut()`).
- Captura de estado de autenticação reativo (`supabase.auth.onAuthStateChange`).

**Associação com Time (Multi-tenant básico):**
- Criação da tabela `team_members` associando `auth.users(id)` com `teams(id)`.
- No primeiro login, vincular o usuário logado ao time demo (`11111111-1111-1111-1111-111111111111`) ou criar time pessoal inicial via trigger ou lógica pós-auth.
- O `TEAM_ID` passa a ser derivado do membership do usuário autenticado no frontend.

**Políticas de Row Level Security (RLS) no Banco:**
- Habilitar RLS em `teams`, `team_members`, `review_rules`, `review_history`, `adrs`.
- Políticas permissivas apenas para membros do time:
  ```sql
  -- Exemplo para review_rules:
  create policy "Membros podem ler regras do time"
    on review_rules for select
    using (exists (
      select 1 from team_members
      where team_members.team_id = review_rules.team_id
        and team_members.user_id = auth.uid()
    ));

  create policy "Membros podem criar/editar regras do time"
    on review_rules for all
    using (exists (
      select 1 from team_members
      where team_members.team_id = review_rules.team_id
        and team_members.user_id = auth.uid()
    ));
  ```
- Bloquear totalmente leitura e gravação anônima (sem JWT autenticado).

**Critérios de aceite:**
- [ ] Página ou modal de login exibe botão "Entrar com GitHub" estilizado de acordo com o tema.
- [ ] O fluxo de OAuth redireciona para o provedor, obtém autorização e retorna para a aplicação com sessão válida.
- [ ] Header atualiza para mostrar dados do usuário autenticado (foto, nome/e-mail) e botão "Sair".
- [ ] Clicar em "Sair" encerra a sessão e redireciona para a tela de login.
- [ ] Rotas internas (`/`, `/regras`, etc.) são inacessíveis para usuários deslogados.
- [ ] Migration cria a tabela `team_members` e ativa RLS com policies restritivas nas 4 tabelas de domínio + `teams`.
- [ ] Chamadas diretas ao Supabase com `anon_key` sem token de autenticação são bloqueadas pelo RLS.

### 6.3 Frontend: escrita de regras **[A CONSTRUIR]** (P1, fora do foco desta fase)

- Salvar o modal de regra: `insert` ao criar, `update` ao editar, com os campos `rule`, `category`, `severity`, `active`.
- Recarregar a lista após salvar e mostrar erro no modal se a gravação falhar.
- Validar: `rule` não vazio.

Critérios de aceite:

- [ ] Criar uma regra a faz aparecer na tabela e no Dashboard sem recarregar a página.
- [ ] Editar uma regra persiste após recarregar.
- [ ] Falha de rede exibe mensagem e mantém o modal aberto.

Pré-requisito de segurança: requer sessão autenticada com RLS habilitado (item 6.2).

### 6.4 Cache de reviews (P2) **[HIPÓTESE]**

Descrito na ADR `proposed` "Estratégia de cache para resultados de review": hash do diff como chave, TTL de 24h, invalidação em novos commits. Requer nova migration. **Não implementar sem a ADR passar para `accepted`.**

### 6.5 Fases futuras do MCP server **[FORA DESTA FASE]**
- Tools `list_adrs`, `get_review_history` e `save_review` **[HIPÓTESE: nomes]**, resources e prompts.
- Demais tools com `team_id` opcional, com o time demo como padrão.
- Trocar os mocks por consultas ao Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_KEY`). Erros do Supabase devem voltar como erro MCP legível, sem vazar a chave.

## 7. Requisitos não funcionais

- TypeScript estrito. Sem `any` novo.
- Seguir os padrões existentes (slices Redux, componentes em `components/ui`, alias `@/`).
- Textos de interface em português do Brasil.
- Nenhum segredo em código ou em commits. `.env` já está no `.gitignore`.
- Autenticação exclusivamente via OAuth 2.0 (Supabase Auth / GoTrue) com fluxo PKCE no navegador.
- Credenciais de cliente OAuth (Client Secret) nunca devem ser expostas no bundle do frontend.
- A `service_role key` só será usada no `mcp-server` (fase futura), nunca no frontend. Nesta fase o server não usa chaves.

## 8. Ambiente de desenvolvimento

```bash
npm install
npx supabase start          # precisa de Docker
npx supabase db reset       # aplica migration e seed
cp apps/web/.env.example apps/web/.env
npm run dev                 # frontend em http://localhost:5173

# MCP server + Inspector (não precisa de Supabase nem de .env)
npm -w apps/mcp-server run build
npm -w apps/mcp-server run inspector   # UI web do Inspector, via stdio
```

Configuração de OAuth local (GitHub App):
- Criar OAuth App no GitHub (Homepage URL: `http://localhost:5173`, Authorization callback URL: `http://localhost:54321/auth/v1/callback`).
- Configurar credenciais no Supabase local (`supabase/config.toml` ou variáveis de ambiente do GoTrue/Docker).

Variáveis:

| Arquivo | Variável | Valor local |
|---|---|---|
| `apps/web/.env` | `VITE_SUPABASE_URL` | `http://localhost:54321` |
| `apps/web/.env` | `VITE_SUPABASE_ANON_KEY` | chave anon demo (ver `.env.example`) |
| `apps/mcp-server/.env` | `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | **Não usadas nesta fase.** Só entram na fase futura (6.5) |

Notas:

- Supabase Studio: `http://127.0.0.1:54323`.
- No WSL, `curl` passa por um proxy. Use `curl --noproxy '*'` para chamar a API local.
- `supabase/config.toml` usa `[local_smtp]` (antes `[inbucket]`).

## 9. Riscos e questões em aberto

| # | Item | Impacto |
|---|---|---|
| 1 | Os nomes e o formato das tools MCP são hipótese | Confirmar antes de implementar |
| 7 | Mocks podem divergir do seed do Supabase | Gerar os mocks a partir do seed e revisar na fase futura |
| 2 | Configuração de credenciais de OAuth (GitHub App) em dev local | Requer criação de OAuth App no GitHub para testes locais completos ou mock de sessão GoTrue |
| 3 | Transição do `TEAM_ID` estático para multi-time com `team_members` | Exige associar usuários ao time demo no primeiro login para manter consistência com dados existentes |
| 4 | Quem busca o diff do PR (agent ou o produto)? | Define se há integração com GitHub |
| 5 | O README cita uma pasta `docs/` (ignorada pelo git) que não existe aqui | Pode haver material do curso fora do repo |

## 10. Instruções para o agente que implementar este PRD
1. Leia `supabase/migrations/00001_init_schema.sql`, `supabase/seed.sql` e `apps/web/src/types/index.ts` antes de escrever código. Os mocks devem espelhá-los.
2. Implemente apenas 6.1 (server mínimo com uma tool mockada + Inspector). Não implemente 6.2, 6.3 nem 6.5 sem pedido explícito.
3. Não use Supabase no `mcp-server` nesta fase. Não altere o schema nem o seed.
4. Rode o build e confirme os critérios de aceite de 6.1 no Inspector antes de concluir.
5. Não invente tabelas, colunas ou rotas além das listadas. Se faltar informação, pergunte.
6. Itens **[HIPÓTESE]** exigem confirmação do usuário.
