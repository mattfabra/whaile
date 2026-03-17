

## Plano: Reconstruir Staking para Solana (Marinade + Jito)

### Resumo

Apagar toda a lógica EVM/Ethereum do módulo de staking e reconstruir com duas opções de rendimento SOL: "Rendimento Clássico" (Marinade → mSOL) e "Rendimento Premium" (Jito → jitoSOL). A interface usa linguagem simplificada sem termos técnicos.

### Arquivos a REMOVER/IGNORAR (lógica morta)

Os seguintes arquivos/componentes EVM serão descartados ou completamente reescritos:
- `src/components/staking/config.ts` — contratos EVM, pools multi-token, testnets Ethereum
- `src/components/staking/hooks/useBlockchainStaking.ts` — ethers.js, ABIs EVM
- `src/components/staking/StakingNetworkAlert.tsx` — referências Ethereum/Sepolia
- `src/components/staking/StakingPools.tsx` — lista multi-token EVM
- `src/components/staking/StakingPositionCard.tsx` — posições WHAI com lock/multiplier EVM
- `src/components/staking/LockPeriodSelector.tsx` — lock periods EVM
- `src/components/staking/TestnetConfig.tsx`
- `src/components/staking/StakingCard.tsx` — orquestrador antigo
- `src/components/staking/dialogs/*` — dialogs antigos (StakeTokensDialog, StakingPositionsDialog, WithdrawStakingDialog e sub-componentes)
- `src/components/staking/components/*` — pool items/search/dropdown EVM
- `src/hooks/useOnchainStaking.ts` — ethers.js staking contract
- `src/contexts/StakingContext.tsx` — contexto antigo
- `src/components/staking/StakingBenefits.tsx`

### Arquivos a CRIAR

**1. `src/services/solana/marinadeStaking.ts`**
- Serviço para interagir com Marinade via `@solana/spl-stake-pool` ou instruções diretas
- Função `depositSOL(connection, signTransaction, amount)`: cria instrução de depósito no pool Marinade (endereço: `mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So` para mSOL mint), assina via callback `signTransaction` do UnifiedWalletContext, envia e confirma via Helius RPC
- Função `withdrawSOL(connection, signTransaction, amount)`: liquid unstake mSOL → SOL
- Função `getBalance(connection, walletAddress)`: lê saldo de mSOL (SPL token) e calcula equivalente em SOL usando exchange rate do pool
- Função `getExchangeRate(connection)`: busca o rate mSOL/SOL do pool on-chain

**2. `src/services/solana/jitoStaking.ts`**
- Mesma estrutura para Jito stake pool (`Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb`)
- Funções: `depositSOL`, `withdrawSOL`, `getBalance`, `getExchangeRate`
- Usa `@solana/spl-stake-pool` com `depositSol` e `withdrawSol` do SPL stake pool program

**3. `src/hooks/useSolanaStaking.ts`**
- Hook unificado que expõe:
  - `classicBalance` / `premiumBalance` (saldos em SOL equivalente)
  - `classicEarnings` / `premiumEarnings` (rendimento = saldo_atual - saldo_depositado, estimado via exchange rate)
  - `deposit(type: 'classic' | 'premium', amount: number)`
  - `withdraw(type: 'classic' | 'premium', amount: number)`
  - `isLoading`, `isDepositing`, `isWithdrawing`
- Usa `signTransaction` do `UnifiedWalletContext`
- Usa `Connection` com `VITE_SOLANA_RPC_URL`

**4. `src/components/earn/EarnStaking.tsx` (REESCRITO)**
- Texto explicativo no topo: "Deposite Solana e ela trabalha por você..."
- Dois cards lado a lado:
  - **Rendimento Clássico — ~7% ao ano**: mostra saldo depositado, rendimento acumulado, botões Depositar/Resgatar
  - **Rendimento Premium — ~8% ao ano**: mesma estrutura
- Input de valor SOL + botão "Depositar Solana"
- Seção "Seus Depósitos" mostrando saldo e rendimento de cada opção
- Botão "Resgatar" para cada opção
- Se não conectado: "Conecte sua carteira Whaile para começar"
- Linguagem: "Depositar Solana", "Resgatar", "Rendimento acumulado", "Rendimento estimado"
- Zero termos técnicos (sem mSOL, jitoSOL, LST, APY, stake, unstake)

### Arquivos NÃO alterados

- Quick Trade, Header, My Wallet, onboarding — intocados
- `src/pages/Earn.tsx` — mantido como está (já importa `EarnStaking`)
- Outras tabs do Earn (Liquidity, Farming, RealYield) — intocadas

### Detalhes técnicos

**Marinade deposit flow:**
1. Usar `@solana/spl-stake-pool` (pacote SPL) com `depositSol()` passando o Marinade stake pool address
2. Pool address Marinade: `8szGkuLTAux9XMgZ2vtY39jVSowEcpBfFfD8hXSEqdGC`
3. mSOL mint: `mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So` (já registrado em `knownTokens.ts`)

**Jito deposit flow:**
1. Usar `@solana/spl-stake-pool` com `depositSol()` passando o Jito stake pool address
2. Pool address Jito: `Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb`
3. jitoSOL mint: `J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn`

**Exchange rate / rendimento:**
- Buscar `stakePool.poolTokenSupply` e `stakePool.totalLamports` do stake pool account
- Rate = totalLamports / poolTokenSupply
- Rendimento = (saldo_mSOL * rate_atual) - saldo_depositado_original
- Para simplificar o MVP: mostrar o saldo de mSOL/jitoSOL convertido para SOL equivalente como "Saldo depositado" e calcular rendimento baseado na diferença com o que foi depositado

**Signing:** Usa `signTransaction` do `UnifiedWalletContext` que já suporta Privy embedded e wallets externas.

