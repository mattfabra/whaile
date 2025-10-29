# Phase 4-5: DEX/Swap On-Chain Completo

## Overview
Sistema completo de DEX (Decentralized Exchange) com swap on-chain, liquidity pools, AMM (Automated Market Maker) e integração com proteção de segurança da Fase 9.

## Components Implementados

### 1. EnhancedSwapInterface
**Path:** `src/components/dex/EnhancedSwapInterface.tsx`

Interface completa de swap com:
- ✅ Seleção de tokens (From/To)
- ✅ Input de amounts com validação
- ✅ Quote automático (debounced 500ms)
- ✅ Price impact display
- ✅ Minimum received calculation
- ✅ Fee display
- ✅ MEV protection integration
- ✅ Slippage control integrado
- ✅ Security check modal before swap
- ✅ Transaction status tracking

**Features:**
- Auto-quote quando amount muda
- Flip tokens button
- Settings modal (slippage + MEV)
- Security check obrigatório antes de swap
- Visual indicators para risk levels

### 2. LiquidityInterface
**Path:** `src/components/dex/LiquidityInterface.tsx`

Interface de liquidity provision com:
- ✅ Add liquidity (dual token input)
- ✅ Remove liquidity (LP token input)
- ✅ Pool info display
- ✅ Share of pool calculation
- ✅ Price ratio display
- ✅ Token approvals automáticos
- ✅ Balance tracking

**Features:**
- Tabs: Add/Remove liquidity
- Price ratio calculator
- Pool share estimator
- Minimum amounts with slippage

## Hooks Implementados

### 1. useOnchainSwap
**Path:** `src/hooks/useOnchainSwap.ts`

Hook principal para operações de swap on-chain:

```typescript
const {
  getQuote,          // Get swap quote
  executeSwap,       // Execute swap
  isQuoting,         // Quote loading state
  isSwapping,        // Swap loading state
  lastQuote,         // Last quote data
} = useOnchainSwap();
```

**Funcionalidades:**

1. **getQuote(tokenIn, tokenOut, amountIn, slippage)**
   - Consulta router contract para quote
   - Calcula price impact
   - Calcula minimum received
   - Estima fee (0.3%)
   - Returns: `SwapQuote`

2. **executeSwap(params)**
   - Step 1: Approve token
   - Step 2: Get fresh quote
   - Step 3: Execute swap via router
   - Handles errors e user rejection
   - Returns: `boolean` (success)

**Workflow:**
```
User Input → Get Quote → Show Security Check → Approve Token → Execute Swap → Confirm
```

### 2. useOnchainLiquidity
**Path:** `src/hooks/useOnchainLiquidity.ts`

Hook para gerenciar liquidity pools:

```typescript
const {
  addLiquidity,           // Add liquidity to pool
  removeLiquidity,        // Remove liquidity from pool
  getUserPositions,       // Get user's LP positions
  getPoolInfo,            // Get pool reserves/info
  isAdding,               // Add loading state
  isRemoving,             // Remove loading state
  isLoadingPositions,     // Positions loading state
} = useOnchainLiquidity();
```

**Funcionalidades:**

1. **addLiquidity(params)**
   - Approve both tokens
   - Calculate minimum amounts
   - Add liquidity via router
   - Returns LP tokens
   - Returns: `boolean`

2. **removeLiquidity(params)**
   - Calculate minimum amounts from reserves
   - Remove liquidity via router
   - Receive both tokens back
   - Returns: `boolean`

3. **getPoolInfo(tokenA, tokenB)**
   - Query pair contract
   - Get reserves (reserve0, reserve1)
   - Get total LP supply
   - Returns: `{ reserveA, reserveB, totalSupply }`

## Smart Contract Integration

### DEX Router (Uniswap V2 Compatible)

**Address:** `CONTRACT_ADDRESSES.dexRouter`

**Functions Used:**
```solidity
// Swaps
swapExactTokensForTokens(amountIn, amountOutMin, path, to, deadline)
swapTokensForExactTokens(amountOut, amountInMax, path, to, deadline)
getAmountsOut(amountIn, path) view returns (uint[] amounts)
getAmountsIn(amountOut, path) view returns (uint[] amounts)

// Liquidity
addLiquidity(tokenA, tokenB, amountADesired, amountBDesired, amountAMin, amountBMin, to, deadline)
removeLiquidity(tokenA, tokenB, liquidity, amountAMin, amountBMin, to, deadline)
```

### ERC20 Token Contract

**Functions Used:**
```solidity
approve(spender, amount) returns (bool)
allowance(owner, spender) view returns (uint256)
balanceOf(account) view returns (uint256)
decimals() view returns (uint8)
```

### Pair Contract

**Functions Used:**
```solidity
getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 timestamp)
token0() view returns (address)
token1() view returns (address)
totalSupply() view returns (uint256)
balanceOf(account) view returns (uint256)
```

## Security Integration

### Transaction Security Check
Antes de cada swap, o sistema executa:

1. **Amount Validation**
   - Check amount > 0
   - Check sufficient balance

2. **Risk Analysis**
   - Large transaction detection (> $100k)
   - High slippage warning (> 5%)
   - Price impact calculation
   - Rate limiting check
   - Contract verification

3. **MEV Protection**
   - Analyze MEV risk based on trade size
   - Recommend trade splitting for large amounts
   - Apply optimal slippage
   - Use private RPC if configured

4. **User Confirmation**
   - Display all warnings
   - Block if critical risk
   - Require explicit confirmation

### MEV Protection Flow
```
Amount > $50k → High MEV Risk → Recommend Split + Private RPC
Amount > $10k → Medium MEV Risk → Auto-split if enabled
Amount < $10k → Low MEV Risk → Standard protection
```

## Usage Examples

### Basic Swap
```tsx
import { EnhancedSwapInterface } from '@/components/dex/EnhancedSwapInterface';

function SwapPage() {
  return (
    <div className="max-w-md mx-auto">
      <EnhancedSwapInterface />
    </div>
  );
}
```

### Add Liquidity
```tsx
import { LiquidityInterface } from '@/components/dex/LiquidityInterface';

function LiquidityPage() {
  return (
    <div className="max-w-md mx-auto">
      <LiquidityInterface />
    </div>
  );
}
```

### Custom Swap with Hook
```tsx
const { getQuote, executeSwap } = useOnchainSwap();

const handleSwap = async () => {
  // Get quote first
  const quote = await getQuote('0x...', '0x...', '100', 0.5);
  
  if (quote && quote.priceImpact < 5) {
    // Execute swap
    const success = await executeSwap({
      tokenIn: '0x...',
      tokenOut: '0x...',
      amountIn: '100',
      slippage: 0.5
    });
  }
};
```

## Configuration

### Contract Addresses
```typescript
// src/config/contractAddresses.ts
export const CONTRACT_ADDRESSES = {
  dexRouter: '0x5234...',       // DEX Router
  dexFactory: '0x6234...',      // DEX Factory
  liquidityPools: [
    '0x7234...',                // WHAI/USDC Pool
    '0x8234...',                // WHAI/WETH Pool
  ],
};
```

### Supported Tokens
```typescript
const MOCK_TOKENS = [
  { address: '0x1234...', symbol: 'WHAI', name: 'Whaile Token' },
  { address: '0x5678...', symbol: 'USDC', name: 'USD Coin' },
  { address: '0x9abc...', symbol: 'WETH', name: 'Wrapped Ether' },
  { address: '0xdef0...', symbol: 'DAI', name: 'Dai Stablecoin' },
];
```

## AMM (Automated Market Maker) Logic

### Constant Product Formula
```
x * y = k

Where:
x = Reserve of Token A
y = Reserve of Token B
k = Constant product

Price = y / x
```

### Swap Calculation
```typescript
// Input: amountIn, reserveIn, reserveOut
// Output: amountOut

amountInWithFee = amountIn * (1 - fee)
numerator = amountInWithFee * reserveOut
denominator = reserveIn + amountInWithFee
amountOut = numerator / denominator
```

### Price Impact
```typescript
priceImpact = (amountOut / reserveOut) * 100
```

### Slippage Protection
```typescript
minimumReceived = amountOut * (1 - slippage / 100)

// Transaction reverts if actual output < minimumReceived
```

## Error Handling

### Common Errors

1. **"Insufficient allowance"**
   - Solution: Automatic approval before swap
   - User approves once, then swaps

2. **"Insufficient liquidity"**
   - Pool doesn't have enough reserves
   - Reduce swap amount or split trade

3. **"Slippage exceeded"**
   - Price moved unfavorably
   - Increase slippage or retry

4. **"Transaction rejected"**
   - User cancelled in wallet
   - Graceful error handling

5. **"Expired deadline"**
   - Transaction took too long
   - Automatically set 20-minute deadline

## Gas Optimization

### Approval Strategy
```typescript
// Approve max once instead of per transaction
approve(router, ethers.MaxUint256)
```

### Batch Operations
```typescript
// For multiple swaps, consider batching
// Saves gas vs individual transactions
```

### Deadline Management
```typescript
// 20-minute deadline balances security vs flexibility
deadline = Math.floor(Date.now() / 1000) + 60 * 20
```

## Testing

### Manual Test Scenarios

1. **Basic Swap:**
   - Enter amount → Check quote → Execute swap
   - Verify price impact < 5%
   - Confirm transaction completes

2. **Large Swap:**
   - Enter $50k+ amount
   - Verify high MEV risk warning
   - Check split trade recommendation

3. **High Slippage:**
   - Set slippage > 5%
   - Verify warning appears
   - Confirm security check shows high risk

4. **Add Liquidity:**
   - Enter both token amounts
   - Check price ratio
   - Execute and receive LP tokens

5. **Remove Liquidity:**
   - Enter LP token amount
   - Check estimated token returns
   - Execute and receive both tokens

## Production Considerations

### Before Mainnet:

1. **Contract Verification**
   - Verify all contract addresses
   - Audit router and factory contracts
   - Test on testnet extensively

2. **Token Whitelist**
   - Maintain list of verified tokens
   - Warn on unknown tokens
   - Implement token metadata service

3. **Price Oracle**
   - Integrate Chainlink or similar
   - Use TWAP for manipulation resistance
   - Fallback oracle sources

4. **Liquidity Monitoring**
   - Track pool liquidity levels
   - Alert on low liquidity
   - Recommend alternative pools

5. **MEV Protection**
   - Partner with Flashbots/private RPC
   - Implement order routing optimization
   - Consider limit orders

## Related Documentation

- Phase 3: Staking (PHASE3_STAKING_UI_README.md)
- Phase 8: Governance (PHASE8_GOVERNANCE_README.md)
- Phase 9: Security (PHASE9_SECURITY_README.md)

---

**Status:** ✅ Phase 4-5 Complete  
**Next:** Phase 6-7 (Yield Farming & Analytics) ou Phase 10 (Analytics Dashboard)
