

## Acelerar carregamento das abas Liquidez e Farming

### Causa raiz da lentidão

Investigando `src/services/solana/meteoraFarming.ts` e `src/services/solana/meteoraLiquidity.ts`, identifiquei que **toda listagem é sequencial** e cada pool dispara dezenas de RPC calls pesadas:

1. **`getPoolsInfo` (Farming) e `getLiquidityPoolsInfo` (Liquidez)** rodam um `for ... await` em cima de 3 e 7 pools respectivamente, e dentro de cada iteração chamam:
   - `DLMM.create(connection, poolAddress)` — que internamente faz **vários `getAccountInfo` + `getMultipleAccounts`** para descobrir bin arrays.
   - `dlmmPool.getActiveBin()` — outra round-trip RPC.
   - O `for` espera o pool anterior terminar antes de começar o próximo. Resultado: ~7 pools × ~1–2s cada = **7–15s só para a aba abrir**.

2. **`loadEarnings` (Farming) e `loadOnChainPositions` (Liquidez)** fazem outro `for await` por pool depois que os depósitos chegam, mesmo quando o usuário não tem posição naquele pool. Cada chamada `getUserPositionValue` / `getUserLiquidityPosition` reaproveita o `dlmmCache` (bom), mas ainda chama `getPositionsByUserAndLbPair` de forma sequencial — adiciona mais alguns segundos.

3. **Sem cache entre re-renders**: cada vez que o usuário troca de aba, o hook re-monta e refaz tudo do zero, mesmo que os dados de pool tenham acabado de ser buscados há 5 segundos.

4. **Skeleton bloqueante**: `isLoading` só vira `false` quando **todos** os pools terminam. Não há renderização incremental.

5. **`fetchDexScreenerData` é serial com o resto** — pequeno, mas soma latência.

### O que vai mudar

#### 1) Paralelizar todas as buscas de pool (`Promise.all` em vez de `for await`)
- **`src/services/solana/meteoraFarming.ts > getPoolsInfo`**: trocar o `for` por `Promise.all(Object.entries(...).map(async ...))`. Mantém o `dlmmCache` e o `withTimeoutFallback` por pool (cada pool isolado, um pool lento não trava os outros).
- **`src/services/solana/meteoraLiquidity.ts > getLiquidityPoolsInfo`**: mesma mudança. Os 7 pools passam a carregar em paralelo. Tempo cai de ~7×t para ~1×t.
- **`src/hooks/useMeteoraFarming.ts > loadEarnings`** e **`useMeteoraLiquidity.ts > loadOnChainPositions`**: paralelizar com `Promise.all`, e **pular pools sem depósito antes da chamada RPC** (já tem o early-continue, manter).

#### 2) Cache module-scope com TTL para resultados de pool
- Adicionar em ambos os services um cache de `getPoolsInfo()` / `getLiquidityPoolsInfo()` com TTL de 60s.
- Resultado: trocar de aba Liquidez → Staking → Liquidez não refaz nada nos primeiros 60s. Idem se o usuário entra em Earn pela primeira vez no dia e troca entre tabs.
- Cache invalidável manualmente via `refreshData()` (botão de refresh continua funcionando).

#### 3) Render incremental: mostrar pools assim que chegam
- Em `useMeteoraFarming.ts` e `useMeteoraLiquidity.ts`, em vez de aguardar todos os pools antes de `setPools(...)`, fazer:
  - Renderizar imediatamente uma lista "esqueleto" dos pools (já sabemos os nomes/pares — vêm do objeto estático `LIQUIDITY_POOLS` / `DLMM_POOLS`).
  - Atualizar APY/TVL/feeRate de cada card individualmente conforme o `Promise.all` resolve.
- Implementação: fazer `setPools` com os metadados estáticos + `available: true, estimatedApy: 0` antes do RPC; depois cada `Promise.allSettled` atualiza só o pool correspondente via `setPools(prev => prev.map(...))`.
- `isLoading` vira `false` imediatamente após o setState inicial — usuário vê os cards e botões "Depositar" funcionais em <100ms.

#### 4) Lazy DexScreener
- `fetchDexScreenerData()` continua, mas dispara em paralelo com `DLMM.create` (não sequencial). Já fica assim com o `Promise.all` do item 1.

#### 5) Lazy `getActiveBin` por pool
- `getActiveBin()` só é necessário para mostrar o `feeRate`/APY no card. Como o card já renderiza com fallback "Rendimento variável", essa chamada vira opcional/diferida e não bloqueia exibição.

### Arquivos alterados

- `src/services/solana/meteoraFarming.ts` — paralelizar `getPoolsInfo`, adicionar cache TTL.
- `src/services/solana/meteoraLiquidity.ts` — paralelizar `getLiquidityPoolsInfo`, adicionar cache TTL.
- `src/hooks/useMeteoraFarming.ts` — render incremental + paralelização de `loadEarnings`.
- `src/hooks/useMeteoraLiquidity.ts` — render incremental + paralelização de `loadOnChainPositions`.

### Sem alterações

- `LiquidityZapInDialog.tsx` (modal já corrigido).
- Lógica de depósito/resgate (`addLiquidity`, `removeLiquidity`, zap-in).
- Banco, Alfred, Staking, RWA, outras abas.
- RPC central (`src/services/solana/rpc.ts`) — só será reaproveitado.

### Resultado esperado

- **Antes**: aba Liquidez/Farming demora 7–15s mostrando só skeleton.
- **Depois**: cards aparecem instantaneamente com nome do par + botão "Depositar" funcional. APY/TVL/rendimento acumulado aparecem de forma incremental (1–2s cada) sem travar a UI. Trocar de aba dentro de 60s não refaz nenhuma chamada.

### Critério de sucesso

1. Abrir `/earn?tab=liquidity` mostra os 7 cards em <500ms (mesmo sem APY ainda).
2. Abrir `/earn?tab=farming` mostra os 3 cards em <500ms.
3. Trocar entre as duas abas é instantâneo dentro de 60s.
4. Botão de refresh manual continua forçando recarga real.
5. Depósito e resgate seguem funcionando exatamente como antes.

