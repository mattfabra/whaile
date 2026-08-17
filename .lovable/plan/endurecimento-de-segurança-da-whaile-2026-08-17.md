# Endurecimento de segurança da Whaile

Nenhuma operação (tela ou Alfred) muda de comportamento. Todo o trabalho é em chaves, permissões, validação e cabeçalhos.

## O que foi confirmado no código agora

Verificado nesta auditoria (não é suposição):

1. **Chave do Helius exposta no bundle** — a chave `701d5521-...` aparece como fallback literal em 10 arquivos do cliente (`network.config.ts`, `useSolanaSign.ts`, `UnifiedWalletContext.tsx`, `kaminoKtx.ts`, `useAlfredOperationExecutor.ts`, `KaminoLendingTab.tsx`, entre outros). Existe o proxy `solana-rpc-proxy`, mas o fallback anula a proteção.
2. **`.env` não está no `.gitignore`** — o arquivo com a chave do Helius pode ter ido para o histórico do Git.
3. **`send-whatsapp` é totalmente aberta** — CORS `*`, sem JWT, aceita `phone` e `message` arbitrários. Qualquer pessoa na internet pode disparar WhatsApp usando o seu crédito Z-API. Mesmo padrão em `telegram-send`, `alfred-tts` e `alfred-stt` (custo de API sem autenticação).
4. **Sem rate limit no login** — a tabela `login_attempts` existe no banco, mas nenhum código do app escreve ou lê nela.
5. **Sem cabeçalhos de segurança** — não existe `public/_headers`; sem CSP, HSTS, `X-Frame-Options` ou `Referrer-Policy`.
6. **Linter do Supabase: 41 avisos** — policies concedendo acesso ao papel `anon` em várias tabelas de usuário (`alfred_preferences`, `analytics`, `audit_log` e outras) e funções `SECURITY DEFINER` executáveis por anônimos.

Já corretos, sem ação: chave publicável (anon) no cliente é o esperado; RLS está habilitado em todas as tabelas; consultas usam o SDK parametrizado (sem SQL cru); senhas ficam no Supabase Auth (bcrypt); segredos de 2FA em tabela separada; sem uploads de arquivo no app.

## O que será feito

### 1. Chaves e segredos
- Remover todos os fallbacks literais da chave Helius; o cliente passa a usar só o proxy `solana-rpc-proxy`. Comportamento igual, sem chave no bundle.
- Adicionar `.env` ao `.gitignore` e rotacionar a chave do Helius (você gera a nova no painel; eu atualizo o secret). Limpeza do histórico do Git é feita por você com `git filter-repo`/BFG — instruções no fim.

### 2. Funções de borda (custo e abuso)
- `send-whatsapp`, `telegram-send`, `alfred-tts`, `alfred-stt`: exigir JWT válido do chamador ou `INTERNAL_SECRET` (para chamadas servidor-a-servidor), e restringir CORS à allowlist já existente em `_shared/cors.ts`.
- Validação de entrada com Zod em todas as funções que ainda recebem `req.json()` sem schema, com retorno 400 claro.
- Rate limit por IP/usuário nas funções caras (Alfred, TTS/STT, WhatsApp), no mesmo padrão já usado em `dex-execute-swap`.
- `whatsapp-webhook` e `telegram-webhook` mantêm CORS aberto (provedor externo), mas passam a validar o token/assinatura do provedor.

### 3. Banco de dados
- Migração que reescreve as policies para `TO authenticated` onde hoje o papel `anon` está incluído indevidamente, mantendo exatamente a mesma regra de `auth.uid()`.
- `REVOKE EXECUTE ... FROM anon` nas funções `SECURITY DEFINER` que não precisam ser públicas.
- Conferir os `GRANT` de cada tabela para bater com as policies.

### 4. Proteção de sessão e login
- Registrar tentativas em `login_attempts` e bloquear após 5 falhas em 15 minutos por e-mail/IP (via edge function, não no cliente).
- Ativar proteção contra senhas vazadas e verificação de captcha no Supabase Auth (configuração no painel — eu indico onde clicar).

### 5. Transporte e navegador
- Criar `public/_headers` com HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` e uma CSP compatível com Privy/Supabase/Helius/Jupiter.
- Remover as metatags `Cache-Control: no-store` do `index.html`, que hoje derrubam o cache do app sem ganho de segurança.

### 6. Dependências
- Rodar varredura de dependências e aplicar apenas atualizações sem quebra; vulnerabilidades que exigem major bump ficam listadas para você decidir.

## Ordem de execução

1. Chaves (fallbacks + `.gitignore`) — sem risco.
2. Cabeçalhos e CSP.
3. Funções de borda (auth, CORS, Zod, rate limit).
4. Migração de policies e grants.
5. Rate limit de login.
6. Varredura de dependências.

## O que depende de você

- Rotacionar a chave Helius no painel e me passar a nova (vai como secret, não no código).
- Limpar o histórico do Git do `.env` (o ambiente aqui não executa comandos de git que alteram estado).
- Ativar captcha e proteção de senha vazada no painel do Supabase Auth.
