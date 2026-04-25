## Problema

A posição de liquidez USDT/USDC é detectada on-chain (logs confirmam: `aggregated USDT/USDC totalTokenA: 0.979039, totalTokenB: 0.993149`), mas:

1. A aba **Posições** mostra "Você ainda não tem posições ativas".
2. O bloco **Minhas Posições de Liquidez** no Personal Portfolio aparece e some.
3. Não há indicação visual de rendimento (fees acumulados de 0.000016 USDT/USDC).
4. Personal Portfolio não direciona para a aba Posições ao clicar.

## Causas identificadas

1. **`useMeteoraLiquidity.isLoading` é setado para `false` imediatamente** (`loadData` linha 275), antes da descoberta on-chain terminar. Resultado: `EarnPositions` calcula `hasPositions=false` no primeiro render e mostra empty state. Quando a descoberta termina ~700ms depois, deveria atualizar — mas se houver qualquer erro silencioso no insert do Supabase ou um re-render que limpe `userDeposits`, a posição "some".

2. **`loadUserDeposits` pode lançar exceção** se `error` do select Supabase não for nulo (linha 156). A exceção zera silenciosamente o estado e nada é re-tentado.

3. **Race condition em `setOnChainPositions`**: `loadOnChainPositions` (linha 224) só busca pools que já estão em `userDeposits`, e pode sobrescrever valores válidos quando re-roda.

4. **`liquidityPositions` no `useEarnPositions`** já tem fallback para `onChainPositions` (linhas 497-516) — mas se ambos estiverem vazios em algum momento (durante refresh), o estado da UI flicka para empty.

5. **Personal Portfolio**: `LiquidityPositionsBlock` retorna `null` quando vazio sem affordance de navegação. Não há onClick para ir para a aba Posições.

## Mudanças

### 1. `src/hooks/useMeteoraLiquidity.ts`
- Adicionar estado `isDiscovering` separado de `isLoading`, exposto no retorno.
- Em `loadUserDeposits`: envolver insert do Supabase em try/catch individual (não bloquear o set de `userDeposits`); garantir que `userDeposits` seja sempre setado mesmo se Supabase falhar — usando os dados on-chain como fonte de verdade.
- Cache do último `onChainPositions` válido em `useRef` para nunca colapsar para `{}` durante refresh (igual ao padrão `lastValidStakingSnapshotRef` em `useEarnPositions`).
- Adicionar retry automático (1x, com 2s de delay) se a descoberta bulk + per-pool retornarem 0 posições mas o wallet estiver conectado.

### 2. `src/hooks/useEarnPositions.ts`
- Incluir `liquidity.isDiscovering` no cálculo de `isLoading` retornado, para que `EarnPositions` mostre skeleton durante a descoberta inicial e não pisque o empty state.
- Cachear `liquidityPositions` em `useRef` (igual ao staking) para preservar a última lista válida durante refreshes.

### 3. `src/components/earn/EarnPositions.tsx`
- Já está OK estruturalmente. Adicionar uma checagem explícita: se `isLoading || liquidity.isDiscovering`, mostrar `PositionLoading` em vez de `PositionEmptyState`.

### 4. `src/components/portfolio/LiquidityPositionsBlock.tsx`
- Tornar o card clicável: ao clicar, navegar para `/earn` com query param `?tab=positions`.
- Quando `liquidityPositions.length === 0` MAS está carregando, mostrar skeleton compacto em vez de retornar `null` (evita o "some" percebido pelo usuário).
- Mostrar fees acumulados (`earningsA`/`earningsB`) explicitamente como "Rendimento" abaixo do valor atual, em tokens e em moeda.

### 5. `src/pages/Earn.tsx`
- Ler `?tab=positions` da URL ao montar e setar a aba ativa correspondente. Permite que o link do Personal Portfolio abra direto na aba certa.

### 6. Resgate funcional
- Já está implementado em `EarnPositions` via `LiquidityWithdrawDialog` + `liquidityActions.withdraw`. Verificar que o callback `onConfirm` realmente chama `removeLiquidityFromPool` e atualiza o estado. Garantir que após resgate bem-sucedido, `refreshAll` é chamado e o card desaparece (já está no código atual — apenas confirmar que continua funcionando após as mudanças acima).

## Resultado esperado

- Ao entrar em Earn → aba Posições: a posição USDT/USDC aparece imediatamente (com skeleton durante ~700ms se necessário, nunca empty state piscando).
- O card mostra: depositado, saldo atual, **rendimento acumulado em tokens e em R$** (fees), APY estimado, botão "Resgatar tudo" funcional.
- No Personal Portfolio: o card "Minhas Posições de Liquidez" aparece de forma persistente, mostra rendimento, e ao clicar navega para `/earn?tab=positions`.
- Resgate: clicar em "Resgatar tudo" abre o dialog, confirma, executa transação on-chain, e remove o card após sucesso.
