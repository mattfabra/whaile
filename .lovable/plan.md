# Segunda rodada de segurança (checklist do consultor)

Nenhuma operação (tela ou Alfred) muda de comportamento. Só chaves, permissões, validação, limites e cabeçalhos.

## Já feito na rodada anterior (verificado agora)

- Chave Helius removida do bundle; todo RPC passa pelo proxy.
- `.env`, `.env.*` no `.gitignore` (confirmado no arquivo).
- Frontend usa só a chave publicável (anon); service role só em edge functions.
- `public/_headers` com HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- `send-whatsapp`, `telegram-send`, `alfred-tts`, `alfred-stt` com JWT/segredo interno + rate limit + CORS restrito.
- Console/debugger removidos no build de produção (`esbuild.drop`).
- Consultas via SDK parametrizado (sem SQL cru); senhas no Supabase Auth (bcrypt); sem uploads de arquivo.

## O que falta e será feito

### 1. Rate limit e CORS nas funções restantes
Hoje 20+ funções ainda usam `Access-Control-Allow-Origin: *` com `const corsHeaders` próprio. Migrar todas para `buildCorsHeaders` (allowlist) e aplicar `allowRate` do `_shared/guard.ts`:
- **Caras (limite por usuário)**: `alfred-chat`, `morning-call`, `crypto-price-proxy`, `jupiter-proxy`, `dex-swap-quote`, `dex-price-oracle`, `solana-rpc-proxy`.
- **Internas (só cron/segredo)**: `auto-compound`, `collect-system-metrics`, `distribute-mining-rewards`, `update-prices`, `price-monitor`.
- **Webhooks** (`whatsapp-webhook`, `telegram-webhook`): mantêm CORS aberto, mas validam token/assinatura do provedor.

### 2. Limite de uso de IA por usuário (item 22)
Nova tabela `ai_usage_daily` (user_id, dia, contagem por tipo) com RLS e GRANTs. `alfred-chat`, `alfred-tts` e `alfred-stt` incrementam e bloqueiam com mensagem clara ao atingir a cota diária. Contagem no servidor, sem alterar respostas do Alfred abaixo da cota.

### 3. Rate limit de login + proteção contra bots (itens 11 e 13)
- Registrar tentativas em `login_attempts` (tabela já existe, ninguém escreve nela) via edge function `auth-guard`; bloquear após 5 falhas em 15 min por e-mail/IP.
- Ativar CAPTCHA (hCaptcha/Turnstile) no Supabase Auth — validação server-side é feita pelo próprio Auth; eu adapto a tela de login para enviar o token.

### 4. Prompt injection e saída não confiável (item 21)
- Separar rigidamente instrução de sistema e conteúdo do usuário no `alfred-chat`, com delimitadores e regra explícita de ignorar instruções vindas de conteúdo externo (notícias/web search).
- Renderização do Alfred continua em Markdown sanitizado, sem HTML cru.

### 5. Respostas enxutas e erros genéricos (itens 18 e 26)
- Revisar `select('*')` nas funções que devolvem dados ao cliente e limitar às colunas usadas.
- Padronizar erros: mensagem genérica ao cliente, detalhe completo só no log da função (hoje várias devolvem `(e as Error).message`).

### 6. Banco: RLS cosmética e superfícies públicas (itens 4, 7, 8)
- Migração adicionando `TO authenticated` nas policies que hoje incluem `anon` sem necessidade e `REVOKE EXECUTE ... FROM anon` nas funções `SECURITY DEFINER` que não precisam ser públicas.
- Conferir posse por `auth.uid()` em toda leitura/escrita por ID e bloquear campos sensíveis em updates (já há triggers em `profiles`; estender o padrão onde faltar).

### 7. Dependências, logs e backups (itens 27, 28, 29)
- Nova varredura de dependências; aplicar só atualizações sem quebra e listar as que exigem major.
- Revisar logs das funções para nunca imprimir telefone completo, token ou chave.
- Backups: o Supabase já faz diários no plano atual; eu indico onde conferir e testar restauração.

## Notas técnicas

- **Tokens de sessão em cookie http-only (item 9)**: não é possível num SPA Vite + Supabase JS sem servidor próprio; o padrão suportado é `localStorage` com refresh rotativo. Mitigação real é a CSP já ativa. Fica registrado como aceito.
- **HTTPS (item 23)**: hospedagem Lovable já força HTTPS; HSTS ativo.
- **Source maps / .git (item 25)**: build de produção não emite source maps e `.git` não é servido — confirmo na verificação final.
- **Pagamentos (itens 19–20)**: MoonPay é onramp com webhook assinado; vou reconferir a verificação de assinatura em `MOONPAY_WEBHOOK_KEY`.

## O que depende de você

- Ativar CAPTCHA e proteção de senha vazada no painel do Supabase Auth.
- Definir tetos de cobrança/alertas em OpenAI, Helius, Z-API e Supabase.
- 2FA nas contas: Lovable, Supabase, registrador do domínio e e-mail.
