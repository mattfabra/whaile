## Problema

Ao clicar em **Resgatar** no card "Dólar Rendendo" (Ondo USDY) — ou pedir para o Alfred resgatar — a assinatura do Privy **não abre** e o resgate falha silenciosamente. O depósito USDC → USDY funciona, mas o caminho de saída USDY → USDC não chega a pedir assinatura.

## Diagnóstico

O fluxo em `useOndoUsdyDR.withdraw()` executa várias etapas **antes** de chamar `signVersionedTx`:

1. `SELECT amount_usdy FROM rwa_investments …` — se `amount_usdy` estiver `null`/ausente, `targetUsdy = 0`.
2. `fetchUsdyBalance(address)` — se falhar, `throw` antes da assinatura.
3. Se `Math.min(targetUsdy, onchainBal) <= 0` → o hook **não chama Jupiter nem pede assinatura**; apenas apaga as linhas da DB e retorna `success:true` sem swap.
4. `jupiterService.getQuote('USDY', 'USDC', …)` com filtros restritivos (`excludeDexes`, `restrictIntermediateTokens`, `maxAccounts:32`) — se a rota USDY→USDC não fechar sob esses filtros, `quote` vem `null` e a função lança antes de assinar.

Além disso, `USDY` não está no dicionário `KNOWN_DECIMALS` de `jupiterService.ts` (cai no default 6 — que hoje coincide, mas fica frágil), e nenhum `console.log`/`toast` cobre o caso "quote null" para dar sinal ao usuário/dev.

Nenhum log de Jupiter USDY→USDC apareceu na rede — o mais provável é a etapa (3) ou (4): a soma `amount_usdy` está zerada ou a rota restrita não fecha, então o modal Privy nunca abre.

## Plano

### 1. Endurecer `useOndoUsdyDR.withdraw()` (`src/hooks/rwa/useOndoUsdyDR.ts`)
- Fallback de quantidade: se `targetUsdy` (soma DB) ≤ 0, usar `onchainBal` como base (resgatar tudo que estiver on-chain marcado como USDY). Só entrar no "apenas apagar linhas órfãs" quando **on-chain também é 0**.
- Logar cada etapa com `console.log('[OndoUsdyDR][withdraw] …')` (targetUsdy, onchainBal, amountToSwap, resultado do quote) — para futuros diagnósticos.
- Fallback de rota Jupiter: primeira tentativa com os filtros atuais; se `quote?.rawQuote` vier `null`, tentar novamente **sem** `excludeDexes` / `restrictIntermediateTokens` / `maxAccounts` e com `slippageBps: 300`.
- Mensagens de erro específicas: "Não foi possível obter rota USDY→USDC. Tente novamente em instantes." em vez de erro genérico, e propagar via `toast`.
- Garantir `setStatus('withdrawing')` só depois das validações locais para que o botão não trave se o quote falhar cedo.

### 2. Corrigir metadata USDY em `jupiterService.ts`
- Adicionar `USDY: 6` em `KNOWN_DECIMALS` (dentro de `findTokenBySymbol`) para consistência.

### 3. Wiring do Alfred (`useAlfredOperationExecutor.ts`)
- Verificar que `renda_real_resgate` com `product: "ondo-dr"` cai no mesmo `product.withdraw()` já corrigido — nenhuma mudança de lógica prevista, apenas confirmação e um log de entrada.

### 4. Validação
- Testar manualmente pelo card "Resgatar" e pelo Alfred ("resgatar dólar rendendo"): confirmar que o modal Privy abre, a assinatura acontece, a transação confirma e as linhas em `rwa_investments` são apagadas.
- Se a rota USDY→USDC realmente estiver indisponível no Jupiter no momento, o toast passa a explicar isso claramente em vez de simplesmente não fazer nada.

## Escopo

- Frontend/hook apenas: `src/hooks/rwa/useOndoUsdyDR.ts` e um ajuste pequeno em `src/services/solana/jupiterService.ts`.
- **Sem** mudanças em UI global, em outras posições (Kamino, Maple, Meteora), em RLS ou em edge functions.