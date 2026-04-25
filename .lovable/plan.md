## Problema

1. **EARN > Posições fica carregando eternamente**: `isLoading = liquidity.isDiscovering && liquidityPositions.length===0`. Como `isDiscovering` vira `true` no início de `loadUserDeposits` e a chamada `DLMM.getAllLbPairPositionsByUser` pode demorar 30-60s (timeout configurado), a UI fica presa no skeleton.
2. **Personal Portfolio "Minhas Posições de Liquidez" mostra skeleton eterno**: mesma causa — `isDiscoveringLiquidity && length===0` renderiza skeleton sem teto de tempo.
3. **Logs anteriores confirmavam descoberta agregada de USDT/USDC**, mas após reload a posição "some" — provável race entre `setUserDeposits([])` e descoberta on-chain quando o cache `lastValidUserDepositsRef` está vazio (primeiro carregamento da sessão).
4. O retry agendado (linha 246-253) reativa `isDiscovering=true` 2s depois, criando loops de loading.

## Mudanças

### 1. `src/hooks/useMeteoraLiquidity.ts`
- **Watchdog de descoberta**: timeout duro de 8s para `isDiscovering`. Após 8s, força `setIsDiscovering(false)` mesmo se a Promise ainda não retornou. A descoberta continua em background; quando completar, atualiza `userDeposits`/`onChainPositions` normalmente, mas o loading da UI desbloqueia.
- **Cache local persistente em sessionStorage** das últimas posições válidas do wallet (chave `meteora-liq-cache:{address}`). No mount, hidrata `userDeposits` e `onChainPositions` instantaneamente do cache, antes mesmo da descoberta on-chain começar — assim a UI nunca mostra empty/skeleton se já houve uma posição detectada antes.
- **Eliminar loop de retry agressivo**: limitar retry a 1x e nunca religar `isDiscovering` depois do watchdog ter desligado.
- Sempre persistir no cache quando `finalDeposits.length > 0` ou `discoveredMap` tem entradas válidas.

### 2. `src/hooks/useEarnPositions.ts`
- Mudar `isLoading` para considerar APENAS o primeiro segundo de descoberta (combinar com timer local). Após ~2s sem positions, retornar `isLoading=false` para deixar a UI mostrar empty-state ao invés de spinner eterno.
- Manter `isDiscoveringLiquidity` exposto, mas adicionar `liquidityDiscoveryFinished` (boolean) que vira true após o watchdog disparar.

### 3. `src/components/earn/EarnPositions.tsx`
- Trocar a lógica `if (!hasPositions) { if (isLoading) return <Loading/> }` para um timer: skeleton só por no máximo 2.5s, depois exibe `PositionEmptyState` mesmo se descoberta ainda rodando em background. Quando descoberta concluir e encontrar posições, re-renderiza com os cards reais (já acontece via `liquidityPositions`).

### 4. `src/components/portfolio/LiquidityPositionsBlock.tsx`
- Mesmo padrão: skeleton com timeout de 2.5s. Após isso, retorna `null` (não há posições). Quando a descoberta concluir e popular `liquidityPositions`, o card aparece naturalmente.
- Garantir que o card também tenha botão "Resgatar" diretamente (não só navegação), abrindo o mesmo `LiquidityWithdrawDialog`.

### 5. Garantir que aba LIQUIDEZ (StandardLiquidity) já mostre card de "Sua posição" + Resgatar
- Verificar `src/components/earn/StandardLiquidity.tsx` (não lido ainda — a explorar na implementação) e expor um card "Sua posição em {par}" com saldo atual, rendimento e botões "Adicionar mais" / "Resgatar". Se já existe estrutura, apenas garantir que use `liquidity.userDeposits` + `liquidity.onChainPositions` e que `Resgatar` chame `liquidity.withdraw(poolKey)`.

## Arquivos a editar

- `src/hooks/useMeteoraLiquidity.ts` — watchdog + cache de sessão
- `src/hooks/useEarnPositions.ts` — `isLoading` com teto temporal
- `src/components/earn/EarnPositions.tsx` — timer de skeleton 2.5s
- `src/components/portfolio/LiquidityPositionsBlock.tsx` — timer de skeleton 2.5s + botão resgatar
- `src/components/earn/StandardLiquidity.tsx` — card de posição com resgate (se faltar)

## Resultado esperado

- Ao abrir EARN > Posições: se cache de sessão tem posições, aparecem instantaneamente. Se não, skeleton por no máximo 2.5s; depois disso ou a posição aparece (descoberta concluída) ou empty state aparece. Nunca loading eterno.
- Personal Portfolio "Minhas Posições de Liquidez": idêntico — instantâneo do cache, ou skeleton ≤ 2.5s, depois ou aparece o card ou some. Card mostra valor atual + rendimento (fees + impermanent gain) e é clicável para a aba Posições.
- Aba LIQUIDEZ: mostra card "Sua posição em USDT/USDC" com saldo, rendimento e botão "Resgatar tudo" funcional (executa `removeLiquidityFromPool` on-chain e atualiza UI).

## Ajuste definitivo pós-validação

- O cache de liquidez agora é global por wallet em memória + `localStorage` + `sessionStorage`, compartilhado entre Personal Portfolio, Earn > Posições e Liquidez por evento `whaile-liquidity-cache-updated`.
- `useMeteoraLiquidity` não limpa mais posições quando a wallet fica `null` momentaneamente durante hidratação do Privy, evitando flicker para vazio.
- Supabase é aplicado imediatamente como cost basis antes da descoberta on-chain terminar; a descoberta on-chain roda em paralelo com fallback por pool.
- `useEarnPositions` preserva a última posição válida mesmo após uma descoberta transitória vazia, removendo-a só quando houver sinal explícito de resgate/posição nula.
