# Whaile Contracts Frontend Integration Guide

## 📋 Overview

This guide explains how to integrate and use Whaile smart contracts in the frontend application. The integration provides seamless access to WhaileToken (governance), WhaileRouter (DEX), and LiquidityMining (staking) contracts.

## 🚀 Quick Start

### 1. Deploy Contracts

First, deploy the contracts to your desired network:

```bash
# Local Hardhat network
npx hardhat run scripts/deploy.ts

# Sepolia testnet
npx hardhat run scripts/deploy.ts --network sepolia

# Mainnet (use with caution)
npx hardhat run scripts/deploy.ts --network mainnet
```

### 2. Update Contract Addresses

After deployment, update the contract addresses in `src/config/contractAddresses.ts`:

```typescript
export const CONTRACT_ADDRESSES: Record<number, NetworkContracts> = {
  11155111: { // Sepolia
    WhaileToken: '0xYourTokenAddress',
    WhaileFactory: '0xYourFactoryAddress',
    WhaileRouter: '0xYourRouterAddress',
    WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    LiquidityMining: '0xYourMiningAddress'
  }
};
```

### 3. Use in Components

Import and use the hook in your React components:

```typescript
import { useWhaileContracts } from '@/hooks/useWhaileContracts';

function MyComponent() {
  const { 
    isInitialized, 
    isSupported,
    executeSwap,
    getTokenBalance 
  } = useWhaileContracts();

  // Use contract functions...
}
```

## 🔧 Available Functions

### Token Operations

#### Get Token Balance
```typescript
const balance = await getTokenBalance(address);
// Returns: "1000.0" (string in ether format)
```

#### Get Voting Power
```typescript
const votingPower = await getVotingPower(address);
// Returns: "500.0" (string in ether format)
```

#### Delegate Votes
```typescript
const tx = await delegateVotes(delegateeAddress);
await tx.wait(); // Wait for confirmation
```

#### Approve Tokens
```typescript
const tx = await approveToken(spenderAddress, "100.0");
await tx.wait();
```

### Swap Operations

#### Get Swap Quote
```typescript
const amounts = await getSwapQuote(
  "1.0", // amountIn
  tokenInAddress,
  tokenOutAddress
);
// Returns: ["1.0", "0.997"] (array of amounts for each step in path)
```

#### Execute Swap
```typescript
// 1. First approve tokens
await approveToken(routerAddress, amountIn);

// 2. Execute swap
const tx = await executeSwap(
  "1.0", // amountIn
  "0.95", // amountOutMin (with slippage)
  tokenInAddress,
  tokenOutAddress
);
await tx.wait();
```

### Liquidity Operations

#### Add Liquidity
```typescript
// 1. Approve both tokens
await approveToken(routerAddress, amountA);
await approveToken(routerAddress, amountB);

// 2. Add liquidity
const tx = await addLiquidity(
  tokenAAddress,
  tokenBAddress,
  "10.0", // amountA
  "10.0", // amountB
  0.5 // slippage (optional, default 0.5%)
);
await tx.wait();
```

#### Remove Liquidity
```typescript
// 1. Approve LP tokens
const lpBalance = await getLPBalance(tokenA, tokenB);
await approveToken(routerAddress, lpBalance);

// 2. Remove liquidity
const tx = await removeLiquidity(
  tokenAAddress,
  tokenBAddress,
  lpBalance,
  0.5 // slippage
);
await tx.wait();
```

#### Get Reserves
```typescript
const { reserveA, reserveB } = await getReserves(tokenA, tokenB);
// Returns: { reserveA: "1000.0", reserveB: "2000.0" }
```

#### Get LP Balance
```typescript
const balance = await getLPBalance(tokenA, tokenB, userAddress);
// Returns: "5.0" (LP tokens)
```

### Staking Operations

#### Get Pool Info
```typescript
const poolInfo = await getPoolInfo(poolId);
// Returns: {
//   lpToken: "0x...",
//   allocPoint: "100",
//   lastRewardBlock: "12345",
//   accRewardPerShare: "1000000",
//   totalStaked: "5000.0"
// }
```

#### Get User Staking Info
```typescript
const userInfo = await getUserStakingInfo(poolId, userAddress);
// Returns: {
//   amount: "100.0",
//   rewardDebt: "50.0",
//   pendingRewards: "5.0"
// }
```

#### Get Pending Rewards
```typescript
const pending = await getPendingRewards(poolId, userAddress);
// Returns: "5.5" (pending rewards in WHAI)
```

#### Stake Tokens
```typescript
// 1. Approve LP tokens
await approveToken(miningContractAddress, amount);

// 2. Stake
const tx = await stakeTokens(poolId, "10.0");
await tx.wait();
```

#### Unstake Tokens
```typescript
const tx = await unstakeTokens(poolId, "5.0");
await tx.wait();
```

#### Claim Rewards
```typescript
const tx = await claimRewards(poolId);
await tx.wait();
```

## 📝 Example: Complete Swap Flow

```typescript
import { useState } from 'react';
import { useWhaileContracts } from '@/hooks/useWhaileContracts';
import { useToast } from '@/hooks/use-toast';

function SwapComponent() {
  const [amountIn, setAmountIn] = useState('');
  const [loading, setLoading] = useState(false);
  const { executeSwap, getSwapQuote, approveToken, service } = useWhaileContracts();
  const { toast } = useToast();

  const handleSwap = async () => {
    try {
      setLoading(true);

      // 1. Get quote
      const quote = await getSwapQuote(amountIn, tokenIn, tokenOut);
      const amountOut = quote[1];
      
      // 2. Calculate minimum with slippage (0.5%)
      const minAmountOut = (parseFloat(amountOut) * 0.995).toString();

      // 3. Get router address
      const routerAddress = service.getRouterContract().target as string;

      // 4. Approve tokens
      toast({ title: 'Approving tokens...' });
      const approveTx = await approveToken(routerAddress, amountIn);
      await approveTx.wait();

      // 5. Execute swap
      toast({ title: 'Executing swap...' });
      const swapTx = await executeSwap(amountIn, minAmountOut, tokenIn, tokenOut);
      await swapTx.wait();

      toast({ 
        title: 'Swap successful!',
        description: `Swapped ${amountIn} tokens`
      });
    } catch (error: any) {
      toast({ 
        title: 'Swap failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <input 
        value={amountIn}
        onChange={(e) => setAmountIn(e.target.value)}
        placeholder="Amount"
      />
      <button onClick={handleSwap} disabled={loading}>
        {loading ? 'Swapping...' : 'Swap'}
      </button>
    </div>
  );
}
```

## 🔐 Security Best Practices

### 1. Always Check Initialization
```typescript
if (!isInitialized) {
  return <div>Contracts not initialized</div>;
}

if (!isSupported) {
  return <div>Network not supported</div>;
}
```

### 2. Handle Errors Properly
```typescript
try {
  await executeSwap(...);
} catch (error: any) {
  if (error.code === 'ACTION_REJECTED') {
    // User rejected transaction
  } else if (error.code === 'INSUFFICIENT_FUNDS') {
    // Not enough balance
  } else {
    // Other errors
  }
}
```

### 3. Validate User Input
```typescript
const amount = parseFloat(amountInput);
if (isNaN(amount) || amount <= 0) {
  toast({ title: 'Invalid amount', variant: 'destructive' });
  return;
}
```

### 4. Show Transaction Status
```typescript
const tx = await executeSwap(...);
toast({ title: 'Transaction submitted', description: tx.hash });

const receipt = await tx.wait();
if (receipt.status === 1) {
  toast({ title: 'Transaction confirmed!' });
} else {
  toast({ title: 'Transaction failed', variant: 'destructive' });
}
```

## 🌐 Network Support

The contracts are deployed on the following networks:

- ✅ **Hardhat Local** (Chain ID: 31337) - For development
- ⏳ **Ethereum Mainnet** (Chain ID: 1) - Deploy addresses needed
- ⏳ **Sepolia Testnet** (Chain ID: 11155111) - Deploy addresses needed
- ⏳ **BSC Mainnet** (Chain ID: 56) - Deploy addresses needed
- ⏳ **BSC Testnet** (Chain ID: 97) - Deploy addresses needed
- ⏳ **Polygon** (Chain ID: 137) - Deploy addresses needed

To add support for a new network:
1. Deploy contracts to the network
2. Add addresses to `CONTRACT_ADDRESSES` in `src/config/contractAddresses.ts`

## 🧪 Testing

### Local Testing
```bash
# Start local Hardhat node
npx hardhat node

# Deploy contracts (in another terminal)
npx hardhat run scripts/deploy.ts --network localhost

# Run frontend
npm run dev
```

### Testing on Testnet
1. Get testnet ETH from faucet
2. Deploy contracts to testnet
3. Update contract addresses
4. Connect wallet to testnet in app

## 📚 Additional Resources

- [Hardhat Documentation](https://hardhat.org/docs)
- [Ethers.js Documentation](https://docs.ethers.org/v6/)
- [Uniswap V2 Docs](https://docs.uniswap.org/contracts/v2/overview)
- [OpenZeppelin Contracts](https://docs.openzeppelin.com/contracts/)

## 🐛 Troubleshooting

### "Contracts not initialized"
- Check if contracts are deployed on current network
- Verify contract addresses in `contractAddresses.ts`

### "Transaction reverted"
- Check token allowances
- Verify sufficient balance
- Ensure slippage is not too low

### "User rejected transaction"
- Normal behavior when user cancels transaction
- No action needed

### "Insufficient funds"
- User doesn't have enough tokens or ETH for gas
- Show balance in UI before transaction
