

## Acesso completo do Alfred aos ativos do usuário + transferências e alertas

Implementação em 5 partes, sem modificar nenhuma outra tela ou componente da plataforma. Tudo concentrado em: edge function `alfred-chat`, hooks/services do Alfred, e o `useAlfredOperationExecutor`.

---

### Parte 1 — Alfred enxerga os ativos on-chain em tempo real

**Frontend** (`src/services/alfred/alfredService.ts` + `src/hooks/useAlfredChat.ts`):
- Antes de cada chamada `streamAlfred`, montar um snapshot de ativos a partir do `useUnifiedWallet` (já tem `solBalance` e `tokens` via Helius RPC) + `useEarnPositions` (staking/farming/RWA) e enviar como novo campo `userAssets` no payload.

**Edge function** (`supabase/functions/alfred-chat/index.ts`):
- Receber `userAssets` no body; com a lista de mints, chamar `jupiter-proxy` (ação `price` via quote) para obter o preço USD de cada token e a variação 24h via fallback CoinGecko que já existe no arquivo.
- Buscar cotação USD/BRL (já existe `fetchUsdBrl`).
- Construir bloco de contexto e injetar no prompt:

```text
ATIVOS DO USUÁRIO (tempo real):
SOL: 0.029 SOL = $2.51 (R$ 13.05) | 24h: -1.36%
BTC: 0.000014 BTC = $1.03 (R$ 5.35) | 24h: -1.40%
jitoSOL: 0.001 jitoSOL = $0.10 (R$ 0.52)

TOTAL DO PORTFÓLIO: $4.13 (R$ 21.47)

POSIÇÕES ATIVAS:
- Staking Premium Jito: 0.001 jitoSOL
```

- Atualizar SYSTEM_PROMPT com seção "ATIVOS DO USUÁRIO" e templates de resposta para "meus ativos" / "meus investimentos" exatamente nos formatos pedidos pelo usuário.

---

### Parte 2 — Operações com "todos / metade / X%"

**Prompt** (alfred-chat): adicionar regra para detectar quantificadores relativos:
- "todos meus X", "tudo de X", "100% de X" → usar saldo total daquele token (com `0.01 SOL` reservado de fee se token=SOL).
- "metade", "50%" → 50% do saldo.
- "X%" → percentual do saldo.

Com o bloco "ATIVOS DO USUÁRIO" já no contexto, o LLM tem o saldo exato; antes de emitir o JSON de swap, deve responder com o cálculo:

```text
Você tem 0.000212 ETH ($0.48)
Swap de todo seu ETH = 0.000212 ETH → ~0.006 SOL
Confirma?
```

**Executor** (`useAlfredOperationExecutor.executeSwap`): clamp de segurança — se `fromAmount > saldoOnChain` do token, fazer cap automático no saldo real (usando `useUnifiedWallet.tokens` já injetado via hook). Para SOL, sempre subtrair `0.01` de fee buffer quando a quantidade pedida ≥ saldo.

---

### Parte 3 — Transferência para endereço externo (NOVA OPERAÇÃO)

**Prompt** (alfred-chat): adicionar gatilhos "manda", "envia", "transfere para [endereço]" como nova operação `transfer`. Fluxo de 2 passos obrigatório:

1. Alfred valida o endereço via regex base58 (32-44 chars) e responde no chat com o aviso EXATO de irreversibilidade pedido pelo usuário.
2. Após "confirmo", emite JSON novo:

```json
{"type":"confirmation_required","operation":"transfer","summary":"Enviar 0.01 SOL para Xxxx...xxxx","details":{"token":"SOL","amount":"0.01","toAddress":"<base58>","warning":"IRREVERSÍVEL — rede Solana"},"message":"Confira o endereço com cuidado 👆"}
```

**Modal** (`AlfredConfirmationModal`): quando `operation === 'transfer'`, exibir banner vermelho com os 4 avisos ⛔ e o endereço completo em monospace.

**Executor** (`useAlfredOperationExecutor`): novo case `transfer`:
- SOL nativo → reaproveitar `sendSolTransfer` em `src/services/solana/solanaTransferService.ts` (já existe) usando `signLegacyTx`.
- SPL token → criar nova função `sendSplTransfer` no mesmo arquivo (instrução `TransferChecked` do `@solana/spl-token`, criando ATA do destinatário se necessário).

---

### Parte 4 — Alertas de portfólio

**Prompt**: detectar "me avisa se meu portfólio cair X%" e "me avisa quando meu SOL valer R$Y". Emitir:

```json
{"type":"conditional_order","orderType":"portfolio_alert","triggerPercent":-10,"summary":"...","message":"Alerta criado! 🔔"}
```

Reaproveitar fluxo `handleConditionalOrder` em `useAlfredChat.ts` (já existe) — apenas adicionar suporte a `orderType: "portfolio_alert"` salvando em `conditional_orders` com `type='portfolio_alert'` e `trigger_price` representando o percentual ou preço alvo.

**Monitor**: a edge function de monitoramento de preços já existente (`mem://features/alfred-ai/price-monitor-whatsapp-alerts`) será estendida para também consultar valor do portfólio do usuário e disparar quando a queda for atingida — notifica via WhatsApp se conectado.

---

### Parte 5 — Perguntas de análise

Como a Parte 1 já injeta saldos + preços + variação no contexto, basta adicionar instruções no SYSTEM_PROMPT para responder:
- "Qual meu ativo mais valioso?" → maior `valueUSD` da lista.
- "Quanto tenho em dólar/reais?" → soma dos `valueUSD` / `valueBRL`.
- "Meu portfólio subiu/caiu hoje?" → cálculo ponderado pela variação 24h de cada ativo.
- "Vale a pena swap X→Y agora?" → análise combinando preços Jupiter + variação + Tavily (já configurado).

---

### Arquivos alterados

1. `supabase/functions/alfred-chat/index.ts` — recebe `userAssets`, busca preços+variação, injeta novo bloco de contexto, prompt atualizado com Partes 1-5 e operação `transfer`.
2. `src/services/alfred/alfredService.ts` — passa `userAssets` no payload da requisição.
3. `src/hooks/useAlfredChat.ts` — coleta snapshot de `useUnifiedWallet` + `useEarnPositions` antes de enviar; suporta `portfolio_alert`.
4. `src/hooks/useAlfredOperationExecutor.ts` — clamp de saldo + fee buffer SOL no swap; novo case `transfer`.
5. `src/services/solana/solanaTransferService.ts` — adicionar `sendSplTransfer` (manter `sendSolTransfer` existente).
6. `src/components/alfred/AlfredConfirmationModal.tsx` — banner de aviso vermelho para `operation === 'transfer'`.

Sem alteração em outras telas, componentes globais ou esquema do banco (tabela `conditional_orders` já tem os campos necessários).

