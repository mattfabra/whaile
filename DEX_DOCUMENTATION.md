# DEX Platform - Complete Documentation

## Overview

A complete Decentralized Exchange (DEX) platform featuring token swaps, liquidity pools, yield farming, governance, and advanced analytics.

## Table of Contents

1. [Features](#features)
2. [Architecture](#architecture)
3. [User Guide](#user-guide)
4. [Developer Guide](#developer-guide)
5. [API Reference](#api-reference)
6. [Security](#security)
7. [Troubleshooting](#troubleshooting)

---

## Features

### 🔄 Token Swaps
- **Multi-hop routing** for optimal swap rates
- **Slippage protection** with customizable tolerance
- **Price impact calculation** before execution
- **MEV protection** for secure transactions
- **Real-time quotes** with automatic updates

### 💧 Liquidity Pools
- **Add/Remove liquidity** with single-click interface
- **Impermanent Loss calculator** for risk assessment
- **LP token tracking** and position management
- **Fee earnings** from trading volume
- **Search and filter** pools by TVL, APY, or volume

### 🌾 Yield Farming
- **Stake LP tokens** to earn additional rewards
- **Multiple farming pools** with different APYs
- **Automatic reward calculation** based on time staked
- **Flexible staking** - stake and unstake anytime
- **Reward claiming** with gas optimization

### 🗳️ Governance
- **Create proposals** for protocol changes
- **Voting power** based on token holdings
- **Delegation system** for voting rights
- **Proposal execution** after successful votes
- **Transparent voting history**

### 📊 Analytics
- **Real-time trading data** with live updates
- **Top pools by TVL** and trading volume
- **Recent trades table** with transaction details
- **LP profit tracker** with ROI calculations
- **Historical charts** for volume and TVL
- **Pool performance** metrics and trends

---

## Architecture

### Frontend Stack
```
React 18.3.1
TypeScript 5.x
Vite (Build tool)
TailwindCSS (Styling)
Shadcn/ui (Components)
Recharts (Charts)
Ethers.js 6.x (Blockchain)
React Query (Data fetching)
Zustand (State management)
```

### Backend Stack
```
Supabase (Database & Auth)
PostgreSQL (Database)
Edge Functions (Serverless)
Row Level Security (RLS)
Real-time subscriptions
```

### Database Schema

#### Tables

**pools**
- Stores liquidity pool information
- Tracks reserves, TVL, volume, fees
- RLS: Public read, service role write

**transactions**
- Records all DEX transactions
- Types: swap, add_liquidity, remove_liquidity
- RLS: Users can only see their own

**positions**
- Tracks user liquidity positions
- Stores initial value, current value, rewards
- RLS: Users can only see their own

**governance_proposals**
- Stores governance proposals
- Tracks votes, status, execution
- RLS: Public read, authenticated create

**governance_votes**
- Records user votes on proposals
- RLS: Users can only see their own votes

### Key Functions

**get_pool_by_tokens(token0, token1)**
- Returns pool data for a token pair
- Used by swap quote calculations

**calculate_swap_output(pool_id, amount_in, token_in)**
- Implements constant product formula (x * y = k)
- Calculates output amount, price impact, and fees

---

## User Guide

### Getting Started

1. **Connect Wallet**
   - Click "Connect Wallet" in the navigation
   - Select your wallet provider (Phantom, Solflare, or Whaile Wallet)
   - Approve the connection request

2. **Fund Your Wallet**
   - Ensure you have tokens to trade
   - Check supported networks and tokens

### How to Swap Tokens

1. Navigate to **DEX > Swap**
2. Select **"From"** token and enter amount
3. Select **"To"** token
4. Review the quote:
   - Expected output amount
   - Price impact (warn if > 5%)
   - Minimum received (after slippage)
   - Trading fee
5. Adjust **slippage tolerance** if needed (default: 0.5%)
6. Click **"Swap"** and confirm transaction
7. Wait for confirmation

**Tips:**
- High price impact (>5%) means you're moving the market significantly
- Increase slippage for volatile pairs
- Use multi-hop routing for better rates

### How to Provide Liquidity

1. Navigate to **DEX > Liquidity**
2. Find a pool or click **"Create Pool"**
3. Click **"Add"** on the pool card
4. Enter amounts for both tokens
5. Review:
   - Pool share percentage
   - Estimated LP tokens received
   - Impermanent loss warning
6. Click **"Add Liquidity"** and confirm
7. Receive LP tokens

**Understanding Impermanent Loss:**
- Use the **IL Calculator** tab
- Input your position details
- See potential loss vs holding
- Fees earned can offset IL over time

### How to Remove Liquidity

1. Go to **DEX > Liquidity > My Positions**
2. Find your position
3. Click **"Remove"**
4. Enter LP token amount to remove
5. Review amounts you'll receive
6. Confirm transaction

### How to Farm Yield

1. Navigate to **DEX > Farming**
2. Browse available farms
3. Click **"Stake LP Tokens"** on a farm
4. Enter amount to stake
5. Confirm transaction
6. Monitor rewards in **"My Positions"** tab
7. Click **"Claim Rewards"** to harvest

### How to Participate in Governance

1. Go to **DEX > Governance**
2. Browse active proposals
3. Click on a proposal to view details
4. Click **"Vote For"** or **"Vote Against"**
5. Your voting power is based on token holdings
6. Track proposal progress

**Creating Proposals:**
1. Click **"Create Proposal"**
2. Enter title and description
3. Define actions to execute if passed
4. Submit proposal
5. Requires minimum token holdings

---

## Developer Guide

### Setup

```bash
# Clone the repository
git clone <repo-url>

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env

# Start development server
npm run dev
```

### Environment Variables

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key
```

### Project Structure

```
src/
├── components/
│   ├── dex/
│   │   ├── DEXSwap.tsx          # Main swap interface
│   │   ├── LiquidityPools.tsx   # Pool management
│   │   ├── FarmingPools.tsx     # Yield farming
│   │   ├── GovernancePanel.tsx  # Governance UI
│   │   ├── DEXAnalytics.tsx     # Analytics dashboard
│   │   ├── charts/              # Chart components
│   │   ├── analytics/           # Analytics components
│   │   └── dialogs/             # Modal dialogs
│   └── ui/                      # Shadcn components
├── hooks/
│   ├── useDEXTransactions.ts    # Transaction management
│   ├── useDEXStats.ts           # Statistics hook
│   ├── useOnchainSwap.ts        # On-chain swap logic
│   └── useFarming.ts            # Farming hook
├── services/
│   ├── dex/
│   │   ├── swapService.ts       # Swap operations
│   │   └── farmingService.ts    # Farming operations
│   └── contracts/
│       └── dexService.ts        # Smart contract interface
├── pages/
│   └── DEX.tsx                  # Main DEX page
└── types/
    └── contracts.ts             # TypeScript interfaces

supabase/
└── functions/
    ├── dex-execute-swap/        # Swap execution
    ├── dex-swap-quote/          # Quote calculation
    └── dex-liquidity-operations/ # Liquidity management
```

### Adding a New Pool

1. **Database:**
```sql
INSERT INTO pools (
  name,
  token0_symbol,
  token1_symbol,
  token0_address,
  token1_address,
  pool_type,
  fee_rate,
  reserve0,
  reserve1
) VALUES (
  'ETH/USDT',
  'ETH',
  'USDT',
  '0x...',
  '0x...',
  'swap',
  0.003,
  1000,
  2000000
);
```

2. **Frontend will auto-detect** the new pool

### Testing Edge Functions

```bash
# Test swap quote
curl -X POST \
  https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/dex-swap-quote \
  -H "Content-Type: application/json" \
  -d '{
    "tokenIn": "ETH",
    "tokenOut": "USDT",
    "amountIn": "1"
  }'

# Test swap execution (requires auth)
curl -X POST \
  https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/dex-execute-swap \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "tokenIn": "ETH",
    "tokenOut": "USDT",
    "amountIn": "1",
    "minimumAmountOut": "1950"
  }'
```

### Performance Optimization

**React Query Caching:**
```typescript
const { data: pools } = useQuery({
  queryKey: ['pools'],
  queryFn: () => dexService.getAllPools(),
  staleTime: 30000, // 30 seconds
  cacheTime: 300000, // 5 minutes
});
```

**Debouncing Quote Requests:**
```typescript
const debouncedGetQuote = useMemo(
  () => debounce(getQuote, 500),
  [getQuote]
);
```

**Lazy Loading:**
```typescript
const Analytics = lazy(() => import('./components/dex/DEXAnalytics'));
```

---

## API Reference

### Edge Functions

#### dex-swap-quote

**Endpoint:** `/functions/v1/dex-swap-quote`

**Method:** POST

**Request:**
```json
{
  "tokenIn": "ETH",
  "tokenOut": "USDT",
  "amountIn": "1.5"
}
```

**Response:**
```json
{
  "amountIn": "1.5",
  "amountOut": "2925.50",
  "priceImpact": 0.8,
  "slippage": 0.5,
  "fee": "0.0045",
  "route": ["ETH", "USDT"],
  "minimumReceived": "2910.94",
  "poolId": "uuid"
}
```

**Rate Limit:** 20 requests/minute

#### dex-execute-swap

**Endpoint:** `/functions/v1/dex-execute-swap`

**Method:** POST

**Headers:**
```
Authorization: Bearer <user_token>
```

**Request:**
```json
{
  "tokenIn": "ETH",
  "tokenOut": "USDT",
  "amountIn": "1.5",
  "minimumAmountOut": "2910"
}
```

**Response:**
```json
{
  "success": true,
  "txHash": "0x..."
}
```

**Errors:**
- `401` - Unauthorized
- `400` - Invalid parameters
- `404` - Pool not found
- `429` - Rate limit exceeded
- `500` - Server error

#### dex-liquidity-operations

**Endpoint:** `/functions/v1/dex-liquidity-operations`

**Method:** POST

**Add Liquidity:**
```json
{
  "operation": "add",
  "poolId": "uuid",
  "token0Amount": "1.5",
  "token1Amount": "3000"
}
```

**Remove Liquidity:**
```json
{
  "operation": "remove",
  "poolId": "uuid",
  "lpTokens": "50"
}
```

---

## Security

### Implemented Security Features

1. **Row Level Security (RLS)**
   - Users can only access their own data
   - Service role for admin operations
   - Strict read/write permissions

2. **Rate Limiting**
   - 10-20 requests per minute per IP
   - Prevents spam and DoS attacks
   - Configurable limits per function

3. **Input Validation**
   - Server-side validation for all inputs
   - Type checking and sanitization
   - Amount limits and positive number checks

4. **Slippage Protection**
   - User-defined slippage tolerance
   - Transaction reverts if slippage exceeded
   - Default: 0.5%

5. **Price Impact Warnings**
   - Warns users about high price impact (>5%)
   - Prevents accidental large trades
   - Clear UI indicators

6. **Constant Product Validation**
   - Validates x * y = k formula
   - Prevents reserve manipulation
   - 1% tolerance for rounding

### Best Practices

**For Users:**
- Always review transaction details before confirming
- Start with small amounts for testing
- Use appropriate slippage settings
- Monitor for impermanent loss
- Keep your wallet secure

**For Developers:**
- Never expose private keys
- Validate all user inputs
- Use RLS policies properly
- Implement proper error handling
- Test thoroughly before deployment

---

## Troubleshooting

### Common Issues

**"Pool not found" error:**
- Ensure both tokens have an active pool
- Check token symbols are correct
- Pool might not exist for this pair

**"Insufficient liquidity" error:**
- Pool doesn't have enough tokens
- Try a smaller amount
- Check pool reserves

**"Slippage tolerance exceeded":**
- Increase slippage tolerance
- Market moved unfavorably
- Try again with updated quote

**Transaction stuck "Pending":**
- Check wallet for confirmation
- Ensure sufficient gas
- Network might be congested

**LP tokens not showing:**
- Refresh the page
- Check "My Positions" tab
- Transaction might still be processing

### Getting Help

- **Documentation:** [Read full docs](https://docs.lovable.dev)
- **Discord:** [Join community](https://discord.gg/lovable)
- **GitHub Issues:** Report bugs and feature requests

---

## Changelog

### Phase 1 - Critical Fixes ✅
- Fixed transaction persistence
- Connected real market stats with auto-refresh
- Added reserve update validations
- Created transaction history with filters and CSV export

### Phase 2 - Essential Features ✅
- Integrated Farming/Staking functionality
- Added Volume, TVL, and Pool Performance charts
- Implemented search/filter/sort for pools
- Integrated Impermanent Loss Calculator

### Phase 3 - Advanced Features ✅
- Added Top Pools analytics
- Implemented Recent Trades with real-time updates
- Created LP Profit Tracker with ROI
- Enhanced security with rate limiting
- Improved error handling and validation
- Added comprehensive tooltips

### Phase 4 - Professional Polish ✅
- Complete documentation
- Performance optimizations
- Enhanced monitoring and logging
- Production-ready codebase

---

## License

MIT License - See LICENSE file for details

---

**Built with ❤️ using Lovable, React, TypeScript, and Supabase**
