## Objetivo

Garantir que o card "Minha Liquidez" em `Posicoes.tsx` exiba a posição USDT/USDC (e quaisquer outras detectadas on-chain), mesmo quando `userDeposits` (Supabase) está vazio. O SDK e o hook já entregam os dados — o problema é exclusivamente na derivação/render da lista.

## O que NÃO mudar

- `useMeteoraLiquidity.ts` (discovery, watchdog, cache).
- `meteoraLiquidity.ts` (SDK).
- `usePositionsSnapshot.ts`.

## Mudanças em `src/components/earn/Posicoes.tsx`

### 1. Inverter a fonte primária da lista de liquidez

Hoje o cálculo itera primeiro `userDeposits` e usa `onChainPositions` como complemento. Vou inverter: **iterar `onChainPositions` primeiro** (fonte confirmada pelo console), e depois adicionar deposits do Supabase que não tenham contraparte on-chain.

### 2. Envolver em `useMemo`

A lista será memoizada para `[liquidity.userDeposits, liquidity.onChainPositions, liquidity.pools]`, garantindo recomputação quando o hook atualizar.

### 3. Logs de debug temporários

Adicionar (uma única vez por mudança de inputs) console.log com:
- `liquidity.userDeposits`
- `liquidity.onChainPositions`
- `liquidity.pools.length`
- `liquidityItems.length`

Isso permite confirmar via console se o componente está recebendo os dados.

### 4. Condição de skeleton mais segura

Trocar `liquidity.isDiscovering && liquidityItems.length === 0` por uma condição que **não** mostra "Sem posições" enquanto qualquer dado pode ainda chegar:

- Se `liquidityItems.length > 0` → renderiza cards.
- Senão se `liquidity.isDiscovering` OR `liquidity.isLoading` → skeleton.
- Senão → "Sem posições".

### Pseudo-diff

```ts
const liquidityItems = useMemo(() => {
  const seen = new Set<string>();
  const items: LiquidityItem[] = [];

  // FONTE PRIMÁRIA: onChainPositions
  for (const [poolKey, pos] of Object.entries(liquidity.onChainPositions)) {
    if (!pos) continue;
    const has = (pos.totalTokenA ?? 0) > 0 || (pos.totalTokenB ?? 0) > 0
             || (pos.feeA ?? 0) > 0 || (pos.feeB ?? 0) > 0;
    if (!has) continue;
    const poolInfo = liquidity.pools.find(p => p.key === poolKey);
    const dep = liquidity.userDeposits.find(d => d.pool === poolKey);
    seen.add(poolKey);
    items.push({
      poolKey,
      tokenASymbol: poolInfo?.tokenA.symbol ?? poolKey.split('/')[0],
      tokenBSymbol: poolInfo?.tokenB.symbol ?? poolKey.split('/')[1],
      currentA: pos.totalTokenA, currentB: pos.totalTokenB,
      depositedA: dep?.totalA ?? pos.totalTokenA,
      depositedB: dep?.totalB ?? pos.totalTokenB,
      earningsA: Math.max(0, pos.totalTokenA - (dep?.totalA ?? pos.totalTokenA)) + (pos.feeA ?? 0),
      earningsB: Math.max(0, pos.totalTokenB - (dep?.totalB ?? pos.totalTokenB)) + (pos.feeB ?? 0),
    });
  }

  // FONTE SECUNDÁRIA: deposits do Supabase sem contraparte on-chain
  for (const dep of liquidity.userDeposits) {
    if (seen.has(dep.pool)) continue;
    if (dep.totalA <= 0 && dep.totalB <= 0) continue;
    const poolInfo = liquidity.pools.find(p => p.key === dep.pool);
    items.push({
      poolKey: dep.pool,
      tokenASymbol: poolInfo?.tokenA.symbol ?? dep.pool.split('/')[0],
      tokenBSymbol: poolInfo?.tokenB.symbol ?? dep.pool.split('/')[1],
      currentA: dep.totalA, currentB: dep.totalB,
      depositedA: dep.totalA, depositedB: dep.totalB,
      earningsA: 0, earningsB: 0,
    });
  }

  console.log('[DEBUG Posicoes] liquidityItems:', items.length, items);
  console.log('[DEBUG Posicoes] userDeposits:', liquidity.userDeposits);
  console.log('[DEBUG Posicoes] onChainPositions:', liquidity.onChainPositions);
  return items;
}, [liquidity.userDeposits, liquidity.onChainPositions, liquidity.pools]);
```

E na render:

```tsx
{liquidityItems.length > 0 ? (
  liquidityItems.map(...)
) : (liquidity.isDiscovering || liquidity.isLoading) ? (
  <Skeleton className="h-24 w-full" />
) : (
  <Card className="p-4 ...">Sem posições de liquidez.</Card>
)}
```

## Validação

Após o deploy, abrir aba "Posições" com a carteira que já tem USDT/USDC:

- Card esperado: "Par USDT/USDC" • 0.9837 USDT + 0.99 USDC • ~$1.97 • botão "Resgatar tudo".
- Console deve imprimir `[DEBUG Posicoes] liquidityItems: 1 [...]` com `onChainPositions` populado.

Se o card ainda não aparecer, os logs vão mostrar exatamente qual campo está vazio (userDeposits, onChainPositions ou pools), e iteramos a partir daí.

## Arquivos alterados

- `src/components/earn/Posicoes.tsx` (apenas).
