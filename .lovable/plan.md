## Plano em 3 partes

### PARTE 1 — Validar SOL ANTES de qualquer conversão

Hoje o `LiquidityZapInDialog` só valida saldo do token de origem; se o usuário paga em USDC/USDT num par sem SOL (ex.: USDT/USDC) ou paga em SOL num par com SOL, a checagem de "SOL livre suficiente para rent + taxa" só acontece dentro do `meteoraZapIn.executeZapIn` — depois das conversões Jupiter já terem rodado.

Mudanças:

1. Em `src/components/earn/LiquidityZapInDialog.tsx`:
   - Calcular `solUsedInPosition`:
     - Par com SOL e source = SOL → `solUsedInPosition = sourceAmount * (proporção que vai pra perna SOL)`. Como o split exato vem do preview, usar a heurística simples: se source === SOL, considerar `sourceAmount` inteiro consumido (pior caso); se source !== SOL e par tem SOL, `solUsedInPosition = 0` (o SOL será comprado via swap, mas o saldo pré-existente não é tocado).
     - Par sem SOL → `solUsedInPosition = 0`.
   - `solAfterPosition = solBalance - solUsedInPosition` (apenas quando source === 'SOL'; caso contrário comparar `solBalance` direto contra o buffer).
   - Se `solAfterPosition < LIQUIDITY_SOL_BUFFER` (já é 0.07): bloquear botão "Confirmar", exibir banner amarelo no topo do dialog com a mensagem exata pedida ("⚠️ SOL insuficiente para criar posição. Você precisa ter pelo menos 0.07 SOL livre…"), e impedir o `buildPreview` de rodar.
   - O `toast.error` correspondente já existe no `useMeteoraZapIn` — adicionar disparo equivalente quando o usuário tenta confirmar mesmo bloqueado (defesa em profundidade).

2. Em `src/components/earn/SolanaLiquidityPools.tsx`:
   - Mostrar banner amarelo no topo do card do par quando `solBalance < LIQUIDITY_SOL_BUFFER` (par sem SOL) ou `solBalance < LIQUIDITY_SOL_BUFFER + estimativaInvestidaEmSOL` (par com SOL).

### PARTE 2 — Erro "saldo insuficiente" indevido

Hoje em `LiquidityZapInDialog.tsx` (linha 80) `sourceBalance` para `SOL` subtrai `LIQUIDITY_SOL_BUFFER` mesmo quando o par é USDT/USDC e o usuário escolhe pagar em USDC; isso está OK. O bug real: a auto-seleção de source (`suggestSource`) ou um estado anterior pode deixar `source = 'SOL'` quando o usuário tem saldo SOL muito baixo, fazendo `sourceBalance ≈ 0` e disparando o erro mesmo para R$10.

Correções em `LiquidityZapInDialog.tsx` + `useMeteoraZapIn`:

1. `suggestSource` deve preferir USDC/USDT quando o par for stable-stable (USDT/USDC) e o usuário tem saldo desses tokens; só cair em SOL se nenhum dos stables cobrir o valor.
2. A mensagem de erro `"Saldo de {source} insuficiente para esse valor. Disponível bruto: …"` deve mostrar o **disponível líquido** (após buffer) para SOL e o **disponível total** para stables — nunca o "bruto" do SOL (que confunde o usuário).
3. Para par sem SOL: NÃO subtrair `LIQUIDITY_SOL_BUFFER` do saldo USDC/USDT. Apenas validar separadamente que `solBalance >= LIQUIDITY_SOL_BUFFER` para taxas. Se faltar SOL, mostrar banner da Parte 1, não erro de "saldo insuficiente de USDC".

### PARTE 3 — Apagar e reconstruir a página "Posições"

Apagar:
- `src/components/earn/EarnPositions.tsx`
- `src/hooks/useEarnPositions.ts`
- `src/components/earn/StakingPositionCard.tsx`
- `src/components/earn/FarmingPositionCard.tsx`
- `src/components/earn/RwaPositionCard.tsx`
- `src/components/earn/LiquidityWithdrawDialog.tsx` (será reusado em `SolanaLiquidityPools` — manter este e só remover dependência de `useEarnPositions`)

Atualizar consumidores que importam `useEarnPositions`:
- `src/pages/Earn.tsx` → trocar `<EarnPositions />` por `<Posicoes />`.
- `src/components/portfolio/LiquidityPositionsBlock.tsx` → consumir diretamente `useMeteoraLiquidity` em vez de `useEarnPositions`.
- `src/components/portfolio/PortfolioSummary.tsx` → criar hook fino `usePortfolioTotals` que soma staking + liquidez + farming + RWA, ou somar inline a partir dos hooks dedicados.
- `src/hooks/useAlfredChat.ts` → trocar para um novo hook agregador leve `usePositionsSnapshot` (somente leitura, usado pelo Alfred para contexto).

Criar `src/components/earn/Posicoes.tsx` com 4 seções independentes; cada uma tem seu próprio hook, loading, erro:

1. **Staking** — novo hook `useStakingPositions` que lê via RPC os saldos `bSOL` e `JitoSOL` da carteira (mints já mapeados em `useSolanaStaking.ts`) e busca cotação via Jupiter price. Renderiza `StakingCard` (componente novo, simples) com saldo, valor USD/BRL e botão Resgatar (chama `classicStaking.withdraw` / `jitoStaking.withdraw`).

2. **Liquidez** — usar `useMeteoraLiquidity` que já chama `DLMM.getAllLbPairPositionsByUser`. Para CADA `onChainPosition` com saldo > 0 OU fees > 0, renderizar `LiquidityCard` novo: par, tokenA, tokenB, fees, valor total em USD/BRL, botão Resgatar (`LiquidityWithdrawDialog` reaproveitado). Usar RPC Helius (já configurado em `getSolanaConnection`) — não trocar por Ankr (memória técnica fixa Helius como provedor único).

3. **Farming** — novo hook `useFarmingPositions` que lê `farming_deposits` no Supabase com filtro `pool NOT LIKE 'liq-%'` (via cliente Supabase já existente).

4. **Renda Real** — novo hook `useRwaPositions` que lê `rwa_investments` e busca saldo USDY/protegido on-chain via serviços já existentes em `useUSDYBalance`.

Regras da reconstrução:
- Cada seção tem seu próprio `useEffect`, `isLoading`, `error`. Falha de uma não afeta as outras.
- Skeleton individual por seção; ao terminar, mostra dados ou empty-state daquela seção.
- Remover qualquer `withTimeoutFallback([])` no caminho de descoberta de liquidez — aguardar o RPC ou mostrar loading.
- Botão Resgatar em cada card chama o serviço correspondente; após sucesso, refetch só da seção daquela posição.
- Topo da página: `Card` "Valor total investido" somando os 4 totais (nunca subtrai). Usa `convertMoney(totalUsd, brlRate)`.

### Detalhes técnicos

Arquivos novos:
- `src/components/earn/Posicoes.tsx` (página)
- `src/components/earn/positions/StakingSection.tsx`, `LiquiditySection.tsx`, `FarmingSection.tsx`, `RwaSection.tsx`
- `src/components/earn/positions/StakingCard.tsx`, `LiquidityCard.tsx`, `FarmingCard.tsx`, `RwaCard.tsx`
- `src/hooks/positions/useStakingPositions.ts`, `useLiquidityPositions.ts`, `useFarmingPositions.ts`, `useRwaPositions.ts`
- `src/hooks/positions/usePositionsSnapshot.ts` (agregador leve para Alfred/PortfolioSummary)

Arquivos editados:
- `src/components/earn/LiquidityZapInDialog.tsx` — Parte 1 + Parte 2 (banner SOL, validação por tipo de par, mensagem de erro corrigida)
- `src/hooks/useMeteoraZapIn.ts` — `suggestSource` prioriza stables em pares stable-stable
- `src/components/earn/SolanaLiquidityPools.tsx` — banner amarelo de SOL insuficiente por card
- `src/pages/Earn.tsx` — substituir EarnPositions por Posicoes
- `src/components/portfolio/LiquidityPositionsBlock.tsx` — consumir `useLiquidityPositions`
- `src/components/portfolio/PortfolioSummary.tsx` — consumir `usePositionsSnapshot`
- `src/hooks/useAlfredChat.ts` — consumir `usePositionsSnapshot`

Arquivos apagados:
- `src/components/earn/EarnPositions.tsx`
- `src/hooks/useEarnPositions.ts`
- `src/components/earn/StakingPositionCard.tsx`, `FarmingPositionCard.tsx`, `RwaPositionCard.tsx`

### Verificação final
- Erro de SOL aparece ANTES de qualquer swap Jupiter (validação no dialog, não no executor).
- Em USDT/USDC com R$10 e USDC suficiente: nenhum erro de SOL no campo de valor; só banner se `solBalance < 0.07`.
- Página Posições reconstruída com 4 seções independentes.
- Posição USDT/USDC aparece em Liquidez (via `getAllLbPairPositionsByUser` + Helius RPC).
- Portfolio Value = staking + liquidez + farming + RWA, sem subtração.
- Resgate em cada card refaz fetch só daquela seção.