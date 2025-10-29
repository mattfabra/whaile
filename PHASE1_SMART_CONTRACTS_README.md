# PHASE 1: SMART CONTRACTS FUNDAMENTAIS

## ✅ Status: IMPLEMENTADO

Contratos fundamentais para Staking e Governance on-chain do Whaile DEX.

---

## 📋 Contratos Implementados

### 1. WhaileStaking.sol
**Localização:** `contracts/staking/WhaileStaking.sol`

**Funcionalidades:**
- ✅ Sistema de staking com 4 períodos de lock (30, 90, 180, 365 dias)
- ✅ Multiplicadores de rewards baseados no período de lock (1.1x a 2.0x)
- ✅ Cálculo automático de rewards por segundo
- ✅ Múltiplas posições de staking por usuário
- ✅ Emergency withdraw com penalidade de 10% antes do unlock
- ✅ Claim de rewards sem unstake

**Lock Periods:**
| Período | Multiplicador | APY Base |
|---------|---------------|----------|
| 30 dias | 1.1x | 10% |
| 90 dias | 1.25x | 15% |
| 180 dias | 1.5x | 25% |
| 365 dias | 2.0x | 40% |

**Principais Funções:**
```solidity
function stake(uint256 amount, uint256 lockPeriodId) external
function unstake(uint256 positionId) external
function claimRewards(uint256 positionId) external
function getPendingRewards(address user, uint256 positionId) external view returns (uint256)
```

### 2. WhaileGovernor.sol
**Localização:** `contracts/governance/WhaileGovernor.sol`

**Funcionalidades:**
- ✅ Sistema completo de governance baseado em OpenZeppelin Governor
- ✅ Votação on-chain com peso baseado em tokens delegados
- ✅ Threshold de 100,000 WHAI para criar propostas
- ✅ Quorum de 4% do supply total
- ✅ Período de votação de 7 dias
- ✅ Delay de 1 dia antes do início da votação
- ✅ Integração com Timelock para execução segura

**Extensões:**
- GovernorSettings (voting delay, period, threshold)
- GovernorCountingSimple (For/Against/Abstain)
- GovernorVotes (ERC20Votes integration)
- GovernorVotesQuorumFraction (quorum percentage)
- GovernorTimelockControl (timelock integration)

**Principais Funções:**
```solidity
function propose(address[] targets, uint256[] values, bytes[] calldatas, string description) external returns (uint256)
function castVote(uint256 proposalId, uint8 support) external returns (uint256)
function execute(address[] targets, uint256[] values, bytes[] calldatas, bytes32 descriptionHash) external payable returns (uint256)
function queue(address[] targets, uint256[] values, bytes[] calldatas, bytes32 descriptionHash) external returns (uint256)
```

### 3. WhaileTimelock.sol
**Localização:** `contracts/governance/WhaileTimelock.sol`

**Funcionalidades:**
- ✅ Delay de 1 dia entre aprovação e execução de propostas
- ✅ Sistema de roles (Proposer, Executor, Admin)
- ✅ Proteção contra execução imediata de propostas maliciosas
- ✅ Cancelamento de propostas em queue

**Roles:**
- **PROPOSER_ROLE**: Apenas o Governor pode criar propostas
- **EXECUTOR_ROLE**: Qualquer um pode executar (address(0))
- **ADMIN_ROLE**: Gerencia roles do timelock

---

## 🔧 Services TypeScript

### stakingContractService.ts
**Localização:** `src/services/contracts/stakingContractService.ts`

**Funcionalidades:**
```typescript
- getTotalStaked(): Promise<string>
- getUserStakeCount(address: string): Promise<number>
- getUserStake(address: string, positionId: number): Promise<StakingPosition>
- getAllUserStakes(address: string): Promise<StakingPosition[]>
- getPendingRewards(address: string, positionId: number): Promise<string>
- stake(amount: string, lockPeriodId: number): Promise<ContractTransactionResponse>
- unstake(positionId: number): Promise<ContractTransactionResponse>
- claimRewards(positionId: number): Promise<ContractTransactionResponse>
- calculateAPY(lockPeriodId: number): Promise<number>
- estimateRewards(amount: string, lockPeriodId: number, days: number): Promise<string>
```

### governanceContractService.ts
**Localização:** `src/services/contracts/governanceContractService.ts`

**Funcionalidades:**
```typescript
- getGovernanceParams(): Promise<GovernanceParams>
- createProposal(targets, values, calldatas, description): Promise<ContractTransactionResponse>
- getProposalState(proposalId: string): Promise<ProposalState>
- getProposalVotes(proposalId: string): Promise<ProposalVotes>
- castVote(proposalId: string, support: VoteType): Promise<ContractTransactionResponse>
- getVotingPower(address: string): Promise<string>
- queueProposal(...): Promise<ContractTransactionResponse>
- executeProposal(...): Promise<ContractTransactionResponse>
- delegate(delegatee: string): Promise<ContractTransactionResponse>
```

---

## 📦 Deployment

### Deploy Staking
```bash
# Configurar .env
WHAILE_TOKEN_ADDRESS=0x...

# Deploy
npx hardhat run scripts/deploy-staking.ts --network sepolia
```

**Parâmetros de Deploy:**
- `whaileToken`: Endereço do token WHAI
- `initialOwner`: Endereço do owner (deployer)
- `rewardPerSecond`: 0.1 WHAI por segundo

### Deploy Governance
```bash
# Configurar .env
WHAILE_TOKEN_ADDRESS=0x...

# Deploy
npx hardhat run scripts/deploy-governance.ts --network sepolia
```

**Parâmetros de Deploy:**
- **Timelock:**
  - `minDelay`: 86400 segundos (1 dia)
  - `proposers`: [] (será o Governor)
  - `executors`: [] (qualquer um)
  - `admin`: deployer (transferir depois)

- **Governor:**
  - `token`: WhaileToken address
  - `timelock`: WhaileTimelock address
  - `votingDelay`: 7200 blocos (~1 dia)
  - `votingPeriod`: 50400 blocos (~7 dias)
  - `proposalThreshold`: 100,000 WHAI
  - `quorum`: 4%

---

## 🔐 Segurança

### Contratos
- ✅ ReentrancyGuard em todas as funções de state-changing
- ✅ SafeERC20 para transferências de tokens
- ✅ Ownable para funções administrativas
- ✅ OpenZeppelin Governor (battle-tested)
- ✅ Timelock para delay de execução
- ✅ Validações de parâmetros

### Recomendações Pré-Mainnet
1. **Auditoria profissional** (OpenZeppelin, CertiK, Trail of Bits)
2. **Testes extensivos** em testnet (Sepolia/Goerli)
3. **Bug bounty program**
4. **Multi-sig** para funções administrativas
5. **Gradual decentralization** do controle

---

## 📝 ABIs Atualizados

**Localização:** `src/services/contracts/abis.ts`

Novos exports:
- `WHAILE_STAKING_ABI`
- `WHAILE_GOVERNOR_ABI`
- `LIQUIDITY_MINING_ABI` (atualizado)

---

## 🧪 Testing

### Unit Tests
```bash
# Todos os testes
npx hardhat test

# Teste específico
npx hardhat test test/WhaileStaking.test.ts
npx hardhat test test/WhaileGovernor.test.ts

# Com gas report
REPORT_GAS=true npx hardhat test
```

### Integration Tests
```bash
npx hardhat test test/integration/
```

---

## 🎯 Uso no Frontend

### Staking
```typescript
import { stakingContractService } from '@/services/contracts/stakingContractService';

// Initialize
stakingContractService.initialize(provider, signer, STAKING_ADDRESS);

// Stake tokens
await stakingContractService.stake('1000', 2); // 1000 WHAI, 180 dias

// Get user stakes
const stakes = await stakingContractService.getAllUserStakes(userAddress);

// Claim rewards
await stakingContractService.claimRewards(0); // Position 0
```

### Governance
```typescript
import { governanceContractService, VoteType } from '@/services/contracts/governanceContractService';

// Initialize
governanceContractService.initialize(provider, signer, GOVERNOR_ADDRESS, TOKEN_ADDRESS);

// Create proposal
const tx = await governanceContractService.createProposal(
  [targetContract],
  [0n],
  [calldata],
  "Proposal: Increase rewards"
);

// Vote
await governanceContractService.castVote(proposalId, VoteType.For);

// Delegate votes
await governanceContractService.delegate(delegateeAddress);
```

---

## 📊 Métricas e Monitoramento

### Staking Metrics
- Total Value Locked (TVL)
- Total Stakers
- Average Lock Period
- Total Rewards Distributed
- APY por Lock Period

### Governance Metrics
- Total Proposals
- Active Proposals
- Voter Participation Rate
- Average Voting Power
- Quorum Achievement Rate

---

## 🔄 Próximos Passos

### Fase 3: Staking System UI
- [ ] Integrar UI do Staking.tsx com contratos reais
- [ ] Dashboard de posições
- [ ] Calculadora de APY dinâmica
- [ ] Gráficos de crescimento

### Fase 8: Governance UI
- [ ] Interface de criação de propostas
- [ ] Interface de votação
- [ ] Visualização de timelock queue
- [ ] Dashboard de delegação

---

## ⚠️ Avisos Importantes

1. **Delegação de Votos**: Usuários DEVEM delegar seus votos (mesmo para si mesmos) antes de poderem votar
2. **Timelock Transfer**: Após deployment, transferir ownership do WhaileToken para o Timelock para governance completa
3. **Admin Roles**: Revogar TIMELOCK_ADMIN_ROLE do deployer após setup completo
4. **Testing**: Testar EXTENSIVAMENTE em testnet antes de mainnet
5. **Gas Costs**: Operações de governance podem ser caras, considere L2s

---

## 📚 Recursos

- [OpenZeppelin Governor](https://docs.openzeppelin.com/contracts/4.x/governance)
- [Compound Governance](https://compound.finance/governance)
- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js v6](https://docs.ethers.org/v6/)

---

## 🐛 Troubleshooting

### "Insufficient voting power"
- Usuário precisa ter >= 100,000 WHAI delegados para criar propostas
- Verificar com `getVotingPower(address)`

### "Proposal not active"
- Aguardar votingDelay (~1 dia) após criação
- Verificar estado com `getProposalState(proposalId)`

### "Governor: proposal not successful"
- Proposal precisa atingir quorum (4%)
- Mais votos "For" do que "Against"

### "Timelock: operation not ready"
- Aguardar minDelay (1 dia) após aprovação
- Verificar que proposal foi colocado em queue

---

**Status:** ✅ COMPLETO
**Data:** 2025
**Versão:** 1.0.0
