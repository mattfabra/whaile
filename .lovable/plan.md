
# Plano: Corrigir 6 bugs do swap e portfolio

## Resumo

Corrigir polling de confirmação, modal do Alfred travado, tokens mostrando endereço, saldo não atualizando, timing de refresh, e BONK não reconhecido no dropdown.

## Bug 3 + Bug 6 (causa raiz compartilhada)

**Problema**: `fetchBalances` em `UnifiedWalletContext.tsx` só resolve symbol via `SOLANA_KNOWN_TOKENS` (5 tokens). BONK não está lá, então `token.symbol` fica `undefined`. Em `useOnchainAssets`, o fallback usa `token.mint.slice(0,6)` — portanto `getAssetBalance("BONK")` nunca encontra o asset.

**Solução**:
1. Criar `src/services/solana/jupiterTokenCache.ts` — cache da Jupiter Token List (`https://token.jup.ag/strict`)
   - Fetch na inicialização, cache em memória (Map mint → {symbol, name, decimals, logoURI})
   - Função `resolveToken(mint: string)` → retorna info ou `{symbol: mint.slice(0,4)+"...", name: "Unknown"}`
2. Em `UnifiedWalletContext.tsx` `fetchBalances` — após ler tokens do RPC, usar `resolveToken(mint)` para popular `symbol` corretamente
3. Em `useOnchainAssets.ts` — usar o cache também para `name` (já resolvido pelo contexto)
4. Adicionar BONK ao `knownTokens.ts` como fallback estático imediato

## Bug 1 — Swap demora / parece não acontecer

**Problema**: Após assinar, `jupiterService.executeSwap` faz `confirmTransaction` que pode travar. O UI não mostra progresso granular.

**Solução** em `TradingConfirmationDialog.tsx`:
- Já tem `executionStep` — melhorar as mensagens:
  - Após assinar: `"Confirmando transação na rede Solana... ⏳"`
  - Timeout 60s: `"A transação pode estar demorando. Verifique no Solscan."` com link
- Em `jupiterService.ts`: adicionar polling manual com `getSignatureStatuses` a cada 2s por 60s como alternativa ao `confirmTransaction` (que pode falhar silenciosamente)

## Bug 2 — Modal do Alfred fica "Processando" infinito

**Problema**: O `TIMEOUT_MS` no modal é 30s, mas o swap pode levar até 90s (signing + send + confirm). Quando o timeout do modal dispara, o botão cancelar habilita mas a operação continua rodando internamente.

**Solução**:
- Aumentar `TIMEOUT_MS` para 90s no modal (alinhar com executor)
- Adicionar `executionStep` ao modal do Alfred (como no QuickTrade): "Obtendo cotação...", "Aguardando assinatura...", "Confirmando na rede..."
- O executor já faz `setIsExecuting(false)` no finally — garantir que o modal reage

## Bug 4 + Bug 5 — Saldo não atualiza / timing

**Problema**: Os refreshes escalonados (0, 2, 5, 10s) já existem, mas: (a) `fetchBalances` pode ser throttled, (b) o saldo pode não ter mudado no RPC ainda.

**Solução**:
- Em `useOnchainAssets.ts`: após o primeiro refresh, comparar saldos. Se não mudaram, retry com delay crescente (3s, 5s, 8s) — máximo 3 tentativas extras
- Adicionar auto-refresh a cada 30s no `UnifiedWalletContext` — **já existe** (linha 180-181). Confirmar que está funcionando.
- Mostrar indicador "Atualizando..." sutil: adicionar `isRefreshing` state que fica true durante refreshes pós-transação

## Arquivos a editar

1. **`src/services/solana/jupiterTokenCache.ts`** (NOVO) — cache da Jupiter strict list
2. **`src/config/knownTokens.ts`** — adicionar BONK, RAY, PYTH etc. como fallback
3. **`src/contexts/UnifiedWalletContext.tsx`** — usar jupiterTokenCache em fetchBalances para resolver symbols
4. **`src/services/solana/jupiterService.ts`** — substituir `confirmTransaction` por polling com `getSignatureStatuses`
5. **`src/components/trading/quick-trade/TradingConfirmationDialog.tsx`** — mensagens de progresso melhores + link Solscan no timeout
6. **`src/components/alfred/AlfredConfirmationModal.tsx`** — aumentar timeout para 90s, adicionar step messages
7. **`src/hooks/useOnchainAssets.ts`** — smart retry quando saldo não muda + indicador "Atualizando"

## Sequência

1. Jupiter Token Cache + knownTokens (resolve bug 3 + 6)
2. UnifiedWalletContext usa cache (tokens aparecem com nome correto)
3. Polling de confirmação no jupiterService (resolve bug 1)
4. UI de progresso no QuickTrade e Alfred modais (resolve bug 1 + 2)
5. Smart retry no refresh de saldos (resolve bug 4 + 5)
