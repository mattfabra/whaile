

## Diagnóstico dos 3 problemas

**1. Rendimento Premium (jitoSOL) — `Cannot compute other amount threshold, with amount 1`**
O cálculo `Math.floor((amountSOL / rate) * LAMPORTS_PER_SOL)` em `jitoStaking.withdraw` recebe `currentSolEquivalent` que vem cheio de imprecisão de ponto flutuante. Quando o saldo é 0.001 jitoSOL ≈ 0.00103 SOL, o resultado vira `1` lamport — Jupiter rejeita pois é abaixo do mínimo viável para rotear. O `StakingPositionCard` chama `onWithdraw(currentSolEquivalent)` em SOL, mas o serviço reconverte para token novamente, causando dupla conversão e perda de precisão.

**2. Rendimento Clássico — `SolanaError #-32002` (Blockhash not found / tx not received)**
O fluxo Clássico ainda usa o caminho antigo `signTransaction → connection.sendRawTransaction` (não usa `signAndSend`). Em mobile/Privy, o blockhash da quote Jupiter expira antes do envio. `signAndSendVersionedTx` já existe e funciona no Premium — basta o Clássico usar o mesmo caminho.

**3. jitoSOL não aparece no My Wallet/Portfolio**
No `UnifiedWalletContext.fetchBalances` (linha 172): `if (!mint || !uiAmount || uiAmount <= 0) continue;`. Quando `uiAmount` é `0.000000001`, JavaScript pode arredondar para 0 ao parsear. Mas o real problema é que **o filtro está correto**, o jitoSOL está sendo filtrado no `MyWalletPanel` por `t.amount > 0` (que está OK). O usuário relatou anteriormente "ele aparece zerado" — isso significa que o RPC retornou 0 mas o Solscan mostra saldo. Causa: cache de RPC. Solução: filtrar por `amount > 0` (já feito), garantir que tokens com saldo real aparecem usando a soma agregada e adicionar fallback que **lê o saldo direto do mint do jitoSOL/bSOL** quando o token account principal retornar 0 mas existir um secundário.

Na verdade revendo: `tokens.filter(t => t.amount > 0)` já oculta zerados. Se ainda aparece "0.000000" é porque o `amount` tem um residual minúsculo (ex: 1e-9). Solução: usar threshold `> 0.000001` ao filtrar visualmente.

---

## Plano de correção

### Fix 1 — Rendimento Premium: resgate funcional (jitoSOL)
- Em `src/services/solana/jitoStaking.ts`, modificar `withdraw`:
  - Receber **opcionalmente** o `tokenAmount` (em jitoSOL bruto) além de `amountSOL`. Se `tokenAmount` for fornecido, usar diretamente em lamports do token (sem dupla conversão).
  - Garantir mínimo de **0.001 jitoSOL** (~1_000_000 lamports) para evitar erro do Jupiter.
  - Trocar `slippageBps: 100` por `300` (3%) para LSTs pequenos — Jupiter consegue rotear melhor.
- Em `useSolanaStaking.withdraw`, repassar `tokenBalance` (jitoSOL real on-chain) para o serviço.
- Em `StakingPositionCard.handleWithdraw`, passar o `tokenBalance` para `onWithdraw` via segundo parâmetro, e em `EarnPositions.tsx` repassar para `staking.withdraw`.

### Fix 2 — Rendimento Clássico: usar sign-and-send
- Em `src/services/solana/classicStaking.ts`, replicar exatamente o padrão já usado no `jitoStaking`:
  - Adicionar parâmetro `signAndSend?: (tx) => Promise<string>` ao `withdraw`.
  - Se fornecido, usar `signAndSend(tx)` e retornar imediatamente (sem polling longo).
- `useSolanaStaking` já passa `signAndSendTransaction` para ambos — sem mudanças nesse hook.
- Aplicar a mesma proteção de slippage 300 bps e mínimo de token.

### Fix 3 — jitoSOL "0.000000" sumindo do My Wallet
- Em `src/components/wallet/MyWalletPanel.tsx`, trocar o filtro `t.amount > 0` por `t.amount > 1e-6` (oculta poeira < 0.000001).
- Em `src/contexts/UnifiedWalletContext.tsx` (linha 172), o filtro `uiAmount <= 0` já elimina zeros — mas o `uiAmount` pode vir como `0` de um token account vazio paralelo. Adicionar threshold `<= 1e-9` e somar todas as ATAs corretamente (já feito via Map).
- **Importante**: para o caso do usuário em que o Solscan mostra 0.001 jitoSOL mas a DEX mostra 0, é cache. Adicionar um botão visível "Atualizar saldos" já existe — garantir que ele força refetch sem cache (já força).

### Fix 4 — Veracidade dos rendimentos
- O cálculo atual `currentSolEquivalent - depositedSol` é correto **se** `depositedSol` (do banco) refletir o histórico real. Quando o usuário fez sync retroativo, `depositedSol` foi setado igual a `currentSolEquivalent` → rendimento aparece 0. Isso é matematicamente correto: não há histórico para calcular ganho.
- Adicionar nota visual no card: quando `depositDate` veio de `retroactive_sync`, mostrar texto "Rendimento contabilizado a partir de hoje" em vez de "+0.0000 SOL" enganoso.
- Marcar a coluna `source` no upsert (já é `retroactive_sync`) e ler isso no hook para passar uma flag `isRetroactive` ao card.

### Fix 5 — Loading infinito após resgate total (regressão)
- Em `useEarnPositions.ts` linha 577: `isLoading: staking.isLoading && stakingPositions.length === 0` — após resgate, `staking.isLoading` pode ficar travado em `true` se um refetch falhar. Adicionar timeout de segurança (5s) no `useSolanaStaking.refreshBalances` que sempre seta `isLoading=false`.

---

### Resumo de arquivos a editar
1. `src/services/solana/jitoStaking.ts` — withdraw aceita tokenAmount, slippage 300, mínimo 0.001
2. `src/services/solana/classicStaking.ts` — withdraw aceita signAndSend + tokenAmount + slippage 300
3. `src/hooks/useSolanaStaking.ts` — withdraw repassa tokenBalance, timeout no refreshBalances
4. `src/components/earn/StakingPositionCard.tsx` — passar tokenBalance ao onWithdraw, badge "rendimento desde hoje" se retroativo
5. `src/components/earn/EarnPositions.tsx` — propagar tokenBalance no callback
6. `src/hooks/useEarnPositions.ts` — expor flag `isRetroactive` por posição, repassar tokenBalance no withdraw
7. `src/components/wallet/MyWalletPanel.tsx` — filtro `> 1e-6` para ocultar poeira

### Validação esperada
- Premium: clicar Resgatar com 0.001 jitoSOL → assinatura aparece → toast de sucesso instantâneo → saldo zera após refresh.
- Clássico: clicar Resgatar com qualquer bSOL → assinatura única (sem preview modal) → sem erro -32002.
- My Wallet: jitoSOL com 0 não aparece; com 0.001 aparece como "Jito Staked SOL · 0.0010".
- Posições: cards continuam visíveis após resgate parcial; empty state aparece após resgate total.

