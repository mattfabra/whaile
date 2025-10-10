# Whaile DEX Smart Contracts

## Overview

This repository contains the smart contracts for the Whaile DEX, a decentralized exchange built on Ethereum and compatible EVM chains.

## Contracts

### Core Contracts

1. **WhaileFactory.sol** - Creates and manages trading pairs
2. **WhailePair.sol** - Individual liquidity pool for token pairs (AMM)
3. **WhaileRouter.sol** - Main interface for swaps and liquidity management

### Token Contracts

4. **WhaileToken.sol** - Governance token (WHAI) with voting capabilities

### Staking Contracts

5. **LiquidityMining.sol** - Liquidity mining rewards for LP token stakers

## Setup

### Install Dependencies

```bash
npm install
# or
yarn install
```

### Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `DEPLOYER_PRIVATE_KEY` - Private key for deployment
- `SEPOLIA_RPC_URL` - RPC URL for Sepolia testnet
- `ETHERSCAN_API_KEY` - For contract verification

## Compilation

```bash
npx hardhat compile
```

## Testing

Run all tests:
```bash
npx hardhat test
```

Run with gas reporting:
```bash
REPORT_GAS=true npx hardhat test
```

Run specific test:
```bash
npx hardhat test test/WhaileRouter.test.ts
```

## Deployment

### Local Deployment (Hardhat Network)

```bash
npx hardhat run scripts/deploy.ts
```

### Testnet Deployment (Sepolia)

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

### Mainnet Deployment

⚠️ **WARNING**: Ensure you've thoroughly tested on testnet first!

```bash
npx hardhat run scripts/deploy.ts --network mainnet
```

## Contract Verification

After deployment, verify contracts on Etherscan:

```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

Example:
```bash
npx hardhat verify --network sepolia 0x123... "0xDeployerAddress"
```

## Architecture

### Trading Flow

1. User approves tokens to Router
2. Router interacts with Factory to get/create pair
3. Router calls Pair contract to execute swap
4. Pair contract uses constant product formula (x * y = k)
5. 0.3% fee is charged on swaps

### Liquidity Mining Flow

1. Users provide liquidity and receive LP tokens
2. Users stake LP tokens in LiquidityMining contract
3. Rewards (WHAI tokens) accrue per block
4. Users can claim rewards or withdraw staked LP tokens

## Security

### Audits

⚠️ **This code has NOT been audited yet**. Use at your own risk.

Recommended audit firms:
- OpenZeppelin
- CertiK
- Trail of Bits

### Security Features

- ReentrancyGuard on all state-changing functions
- Deadline checks on all time-sensitive operations
- Slippage protection via minimum output amounts
- SafeERC20 for token transfers

## Gas Optimization

Contracts are optimized with:
- Solidity 0.8.20 optimizer enabled (200 runs)
- Efficient storage patterns
- Minimal external calls

## Network Configurations

| Network | Chain ID | WETH/Native Wrapper |
|---------|----------|---------------------|
| Ethereum Mainnet | 1 | 0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2 |
| Sepolia | 11155111 | 0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14 |
| BSC Mainnet | 56 | 0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c |
| BSC Testnet | 97 | 0xae13d989daC2f0dEbFf460aC112a837C89BAa7cd |
| Polygon | 137 | 0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270 |

## Frontend Integration

After deployment, update `src/config/contractAddresses.ts` with deployed addresses:

```typescript
export const WHAILE_CONTRACTS = {
  sepolia: {
    factory: '0x...',
    router: '0x...',
    token: '0x...',
    mining: '0x...',
    weth: '0x...'
  },
  // ... other networks
};
```

## Common Issues

### "Transaction reverted" during deployment
- Check account has enough ETH for gas
- Verify RPC URL is correct
- Try increasing gas limit

### "INSUFFICIENT_LIQUIDITY" error
- Ensure pair has been created
- Add liquidity before attempting swaps

### "EXPIRED" error
- Increase deadline parameter
- Check system time is synchronized

## License

MIT

## Support

For issues and questions:
- GitHub Issues: [your-repo]/issues
- Discord: [your-discord]
- Email: support@whaile.dev
