# Plano: Adicionar logs de debug no fluxo de Resgatar liquidez

Objetivo: instrumentar o fluxo `withdraw` para descobrir por que `signTransaction` aparece como indisponível mesmo com a wallet conectada. Nenhuma correção será aplicada — apenas logs.

## Alterações

### 1. `src/hooks/useMeteoraLiquidity.ts` — função `withdraw`
Adicionar logs no topo da função, antes do loop de espera:

```ts
const withdraw = useCallback(async (poolKey: LiquidityPoolKey) => {
  console.log('[DEBUG hook withdraw] address:', address);
  console.log('[DEBUG hook withdraw] signTransaction:', typeof signTransaction);
  console.log('[DEBUG hook withdraw] isConnected:', isConnected);
  // ... resto inalterado
```

Também adicionar log imediatamente antes da chamada a `removeLiquidityFromPool`:

```ts
console.log('[DEBUG withdraw->service] address:', address);
console.log('[DEBUG withdraw->service] signTransaction:', typeof signTransaction);
const result = await removeLiquidityFromPool(signTransaction, address, poolKey);
```

### 2. `src/components/earn/Posicoes.tsx` — handler do botão Resgatar
Adicionar logs no clique do botão "Resgatar" (e/ou no `onConfirm` passado ao `LiquidityWithdrawDialog`), capturando o objeto inteiro retornado por `useUnifiedWallet()`:

```ts
const wallet = useUnifiedWallet();
// no handler de click / confirm:
console.log('[DEBUG Posicoes click] address:', wallet.address);
console.log('[DEBUG Posicoes click] signTransaction type:', typeof wallet.signTransaction);
console.log('[DEBUG Posicoes click] useUnifiedWallet completo:', wallet);
```

> Observação: não é possível chamar `useUnifiedWallet()` dentro de uma função não-componente (regras dos hooks). Por isso o log do "objeto completo" será feito a partir da referência já obtida no topo do componente — equivalente ao que foi solicitado.

### 3. Sem alterações em
- `signTransaction.ts`
- `meteoraLiquidity.ts` (serviço)
- `LiquidityWithdrawDialog.tsx`
- `UnifiedWalletContext.tsx`

## Resultado esperado
Ao clicar em "Resgatar", o console mostrará:
- valor de `address`
- `typeof signTransaction` (esperamos ver `'function'` ou `'undefined'`)
- snapshot completo do contexto `useUnifiedWallet` no momento exato do clique

Com esses dados decidimos a correção real na próxima rodada.
