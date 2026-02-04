
# Plano de Correção: Race Condition, Pool WETH/WHAI e Staking

## Resumo Executivo

Este plano aborda 4 problemas críticos identificados:
1. Race condition na validação de saldos no Quick Trade
2. DEXSwap usando hook depreciado
3. Interface de Pool WETH/WHAI (já implementada - apenas validar)
4. Deploy do contrato WhaileStaking na Sepolia

---

## Problema 1: Race Condition no Quick Trade

### Causa Raiz
Quando os saldos on-chain estão sendo carregados (`isLoading: true`), a função `getAssetBalance()` retorna `0`. O componente `QuickTrade.tsx` valida o saldo imediatamente ao confirmar, mesmo quando os dados ainda não carregaram.

### Solução
Adicionar verificação de estado de carregamento antes de permitir swaps:

**Arquivo**: `src/components/trading/QuickTrade.tsx`

```text
Alterações:
1. Extrair `isLoading` do hook useOnchainAssets
2. Bloquear confirmação de trade enquanto isLoading === true
3. Adicionar mensagem visual de "Carregando saldos..."
```

**Arquivo**: `src/components/trading/quick-trade/useSwapPanelState.ts`

```text
Alterações:
1. Expor `isAssetsLoading` para componentes filhos
2. Bloquear `handleConfirm` enquanto assets estão carregando
3. Melhorar log de debug para rastreamento
```

---

## Problema 2: DEXSwap usando hook depreciado

### Causa Raiz
O componente `DEXSwap.tsx` importa e usa `useOnchainBalance` (linha 16), que foi marcado como depreciado. Deveria usar `useOnchainAssets`.

### Solução

**Arquivo**: `src/components/dex/DEXSwap.tsx`

```text
Alterações:
1. Substituir import de useOnchainBalance por useOnchainAssets
2. Atualizar chamadas para usar a nova API
3. Garantir sincronização com UnifiedWalletContext
```

---

## Problema 3: Pool WETH/WHAI - Validação

### Status Atual
A interface de criação de pool já existe e está funcional:
- Componente: `CreateWETHWHAIPoolButton.tsx`
- Serviço: `poolCreator.ts`
- Hook: `useLiquidityChecker.ts`
- Integrado em: `LiquidityPools.tsx`

### Ação Necessária
Nenhuma alteração de código. O pool precisa ser criado manualmente via interface:

```text
1. Acessar DEX > Liquidity
2. Conectar wallet com ETH e WHAI
3. Clicar em "Criar Pool WETH/WHAI"
4. Adicionar liquidez inicial (ex: 0.01 ETH + 100 WHAI)
```

---

## Problema 4: Deploy do WhaileStaking

### Status Atual
- Contrato existe: `contracts/staking/WhaileStaking.sol`
- NÃO deployado na Sepolia (campo vazio em `contractAddresses.ts`)
- Script de deploy existe: `scripts/deploy-staking.ts`

### Opção A: Deploy via Remix (Recomendado)

Para evitar problemas de ambiente Node.js, o deploy será feito via Remix IDE:

**Passo 1**: Criar arquivo flattened do WhaileStaking com todas as dependências
**Passo 2**: Usuário faz deploy via Remix com parâmetros:
  - `_whaileToken`: 0x814cba55bcC89E95505fbC81E6a3F417135051D2
  - `initialOwner`: endereço do deployer
  - `_rewardPerSecond`: 100000000000000000 (0.1 WHAI/segundo)

**Passo 3**: Atualizar `contractAddresses.ts` com endereço deployado

### Arquivo a Criar: `contracts/staking/WhaileStakingFlat.sol`

```text
Arquivo flattened contendo:
- IERC20 (OpenZeppelin)
- SafeERC20 (OpenZeppelin)
- Ownable (OpenZeppelin)
- ReentrancyGuard (OpenZeppelin)
- WhaileStaking
```

---

## Arquivos a Modificar

| Arquivo | Tipo | Descrição |
|---------|------|-----------|
| `src/components/trading/QuickTrade.tsx` | Modificar | Adicionar verificação de isLoading |
| `src/components/trading/quick-trade/useSwapPanelState.ts` | Modificar | Expor estado de loading |
| `src/components/trading/quick-trade/SwapActionSection.tsx` | Modificar | Mostrar indicador de loading |
| `src/components/dex/DEXSwap.tsx` | Modificar | Trocar useOnchainBalance por useOnchainAssets |
| `contracts/staking/WhaileStakingFlat.sol` | Criar | Versão flattened para Remix |

---

## Detalhes Técnicos

### 1. Correção Race Condition - QuickTrade.tsx

```typescript
// Antes:
const { assets, getAssetBalance, isOnChain, refresh } = useOnchainAssets();

// Depois:
const { assets, getAssetBalance, isOnChain, isLoading, refresh } = useOnchainAssets();

// Na validação:
const handleConfirmTrade = (details: TradeDetails) => {
  // NOVO: Bloquear se ainda está carregando
  if (isLoading) {
    toast.info("Aguarde, carregando saldos on-chain...");
    return;
  }
  // ... resto da validação
};
```

### 2. Correção DEXSwap.tsx

```typescript
// Antes:
import { useOnchainBalance } from "@/hooks/useOnchainBalance";
const { assets: onchainAssets, isLoading: isLoadingBalances, refresh: refreshBalances } = useOnchainBalance();

// Depois:
import { useOnchainAssets } from "@/hooks/useOnchainAssets";
const { assets: onchainAssets, isLoading: isLoadingBalances, refresh: refreshBalances } = useOnchainAssets();
```

### 3. Estrutura do WhaileStakingFlat.sol

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// === OpenZeppelin Interfaces ===
interface IERC20 { ... }

// === SafeERC20 Library ===
library SafeERC20 { ... }

// === Context ===
abstract contract Context { ... }

// === Ownable ===
abstract contract Ownable is Context { ... }

// === ReentrancyGuard ===
abstract contract ReentrancyGuard { ... }

// === WhaileStaking ===
contract WhaileStaking is Ownable, ReentrancyGuard { ... }
```

---

## Testes a Realizar

1. **Race Condition**:
   - Recarregar página e tentar swap imediatamente
   - Trocar de wallet e tentar swap imediatamente
   - Verificar que mensagem de "Carregando..." aparece

2. **DEXSwap**:
   - Verificar saldos on-chain no swap principal
   - Confirmar que balances atualizam corretamente

3. **Pool WETH/WHAI**:
   - Acessar DEX > Liquidity
   - Criar pool (se não existir)
   - Adicionar liquidez
   - Tentar swap ETH → WHAI

4. **Staking** (após deploy):
   - Fazer stake de WHAI com diferentes lock periods
   - Verificar rewards acumulados
   - Testar unstake após período

---

## Próximos Passos Após Implementação

1. Deploy do WhaileStaking via Remix
2. Transferir WHAI para contrato de staking (rewards)
3. Criar pool WETH/WHAI e adicionar liquidez inicial
4. Testar fluxo completo: ETH → WHAI → Staking → Rewards
