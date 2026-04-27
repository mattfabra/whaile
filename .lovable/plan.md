# Corrigir fluxo pós-resgate de liquidez

## Problemas observados
1. Modal "Resgatar liquidez" fica em **"Resgatando..." infinito** mesmo com a tx já confirmada no Solscan.
2. Posição continua aparecendo em **Posições** e **Minha Liquidez** depois do resgate.
3. **Portfolio Value** e saldos da carteira não refletem o resgate até refresh manual.

## Causa raiz
- Em `src/services/solana/meteoraLiquidity.ts > removeLiquidityFromPool`, após `sendRawTransaction` chamamos `confirmWithTimeout` com **45s** e sem teto duro. Quando a confirmação demora ou a subscription do RPC trava (comum no Helius após tx Meteora pesada), a Promise nunca resolve → `withdraw` no hook nunca retorna → o `LiquidityWithdrawDialog` mantém `isWithdrawing=true` para sempre.
- O hook só limpa `onChainPositions[poolKey]` e dispara `loadUserDeposits()` no caminho de sucesso. Como o caminho nunca completa, a UI mantém o card.
- O `onConfirm` em `Posicoes.tsx` chama apenas `liquidity.refreshData()` no sucesso. Não toca em saldo SOL/USDT/USDC nem no Portfolio Value.

## Mudanças

### 1. `src/services/solana/meteoraLiquidity.ts`
- Em `removeLiquidityFromPool`, envolver a chamada `confirmWithTimeout` com um **teto de 30s** via `Promise.race`. Se estourar, **não tratar como erro** — logar warning e continuar (a tx já está em mempool/confirmada). Retornar `{ success: true, txHash }` mesmo assim, com flag opcional `confirmedOnChain: false` para o hook decidir o toast.
- Manter `confirmWithTimeout` interno como está (ele já tem fallback de polling), só adicionar o teto externo.

### 2. `src/hooks/useMeteoraLiquidity.ts > withdraw`
Reordenar para que a UI atualize **antes** do refetch:
1. Após `removeLiquidityFromPool` retornar success:
   - **Imediatamente** `setOnChainPositions(prev => ({ ...prev, [poolKey]: null }))`.
   - **Imediatamente** `setUserDeposits(prev => prev.filter(d => d.pool !== poolKey))`.
   - Limpar refs `lastValidUserDepositsRef` / `lastValidOnChainPositionsRef` para esse pool (já existe).
   - Reescrever cache local (já existe).
2. Toast de sucesso (com texto adaptado se `confirmedOnChain === false`: "Resgate enviado — pode levar alguns segundos para aparecer").
3. Disparar `supabase.delete()` e `loadUserDeposits()` em background (sem `await` bloqueante para a UI). O `setIsWithdrawing(false)` no `finally` libera o modal de imediato.
4. Garantir que o `try/catch/finally` sempre chame `setIsWithdrawing(false)` — já está, mas validar que nenhum `await` longo fica antes do `return true`.

### 3. `src/components/earn/Posicoes.tsx`
No `onConfirm` do `LiquidityWithdrawDialog`, após sucesso chamar `refreshAll()` em vez de `liquidity.refreshData()` — isso já recarrega staking, liquidity, farming e USDY (saldo da carteira é recarregado via `staking.refreshBalances()` e demais hooks que leem balances).

### 4. `src/components/earn/LiquidityWithdrawDialog.tsx` (defesa em profundidade)
Adicionar um **timeout local de 35s** no `handleConfirm`: se `onConfirm` não retornar em 35s, forçar `setIsWithdrawing(false)` + `onClose()` + toast informativo "A transação pode ter sido concluída — verifique sua carteira em alguns segundos." Isso garante que o modal **nunca** trave, mesmo que o hook falhe em liberar o estado.

## Comportamento esperado
- Modal fecha em ≤30s (sucesso) ou ≤35s (timeout duro), nunca eterno.
- Toast aparece imediatamente após sucesso.
- Card USDT/USDC some de "Minha Liquidez" e "Posições" assim que `withdraw` retorna (state local atualizado antes de qualquer await).
- `refreshAll()` recarrega Portfolio Value e saldos.

## Arquivos editados
- `src/services/solana/meteoraLiquidity.ts`
- `src/hooks/useMeteoraLiquidity.ts`
- `src/components/earn/Posicoes.tsx`
- `src/components/earn/LiquidityWithdrawDialog.tsx`
