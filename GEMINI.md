# DevReview - Instruções e Convenções do Projeto

## MCP Servers
- **Limite de Tools:** Cada servidor MCP configurado no projeto deve expor no **máximo 12 tools**.
- Utilize a propriedade `includeTools` nas configurações de MCP (`.gemini/settings.json` e `.mcp.json.example`) para restringir servidores externos (como GitHub e Supabase) às 12 ferramentas essenciais ao fluxo de code review e gerenciamento do projeto.
- No servidor interno `devreview` (`apps/mcp-server`), manter a quantidade de tools registradas em conformidade com esse limite.
