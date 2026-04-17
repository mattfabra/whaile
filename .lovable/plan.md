
## Plano: Aba Posições funcionando como fonte de verdade on-chain

### Diagnóstico
A aba já tem quase tudo, mas há 3 fragilidades que fazem posições "sumirem":
1. `jitoStaking.getBalance` / `classicStaking.getBalance` usam apenas a ATA padrão (SPL Token v1). Se a conta token foi criada de outra forma (ou se a chamada falha em silêncio), retornam 0.
2. O preço do jitoSOL/bSOL via `jupiter-proxy` endpoint `price` pode falhar e o exchange rate cair pra 1.03/1.02 fixo — aceitável, mas o `solEquivalent` pode ficar 0 se `tokenBalance` for 0 por bug do item 1.
3. O botão "Resgatar" do `StakingPositionCard` está desabilitado quando `currentSolEquivalent <= 0`, mas deveria habilitar sempre que houver token na carteira.

### Mudanças (foco: aba Posições)

**1. Detecção on-chain robusta (`src/services/solana/jitoStaking.ts` e `classicStaking.ts`)**
- Substituir `getAssociatedTokenAddress` + `getAccount` por `connection.getParsedTokenAccountsByOwner(owner, { mint })` — cobre qualquer ATA do usuário (inclusive Token-2022) e retorna o `uiAmount` direto.
- Logar quando encontrar saldo para facilitar debug.

**2. Hook unificado `useStakingPositions` (novo, dentro de `EarnPositions.tsx` ou arquivo dedicado)**
- Lê on-chain jitoSOL e bSOL via RPC Helius.
- Busca preço via `jupiter-proxy` (`price` endpoint, fallback 1.03/1.02 × SOL).
- Retorna `{ jitoBalance, jitoSolEquiv, bsolBalance, bsolSolEquiv, refresh }`.
- Refresh automático a cada 60s.

**3. `StakingPositionCard` — botão Resgatar**
- Habilitar o botão quando `tokenBalance > 0` (não depender só de `currentSolEquivalent`).
- Mostrar texto: "Resgate instantâneo — seu SOL volta em segundos" abaixo do botão.

**4. Sincronização retroativa Supabase (já existe, manter)**
- Continua inserindo registro em `staking_deposits` quando detecta saldo sem histórico, para calcular rendimento futuro.

**5. Farming e RWA (já funcionam, manter)**
- `useMeteoraFarming` lê `farming_deposits` filtrado por wallet.
- `useRwaInvestments` lê `rwa_investments` filtrado por wallet.
- Ambos já têm card e botão Resgatar.

**6. Empty state (já existe, manter)**
- "Você ainda não tem posições ativas" + botão "Explorar investimentos" → leva para aba `staking`.

### Arquivos editados
- `src/services/solana/jitoStaking.ts` — usar `getParsedTokenAccountsByOwner`
- `src/services/solana/classicStaking.ts` — idem
- `src/components/earn/StakingPositionCard.tsx` — habilitar Resgatar com `tokenBalance > 0`, adicionar texto "Resgate instantâneo"
- `src/components/earn/EarnPositions.tsx` — passar `tokenBalance` ao card; refresh automático 60s
- `src/hooks/useSolanaStaking.ts` — expor `classicTokenBalance`/`premiumTokenBalance` para o card

### Não muda
Quick Trade, Alfred, Lending, Farming logic, RWA logic, EarnStaking (já redireciona "Resgatar" para Posições conforme política).
