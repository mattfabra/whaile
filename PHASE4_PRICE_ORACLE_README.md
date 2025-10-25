# 📊 Phase 4: Multi-Source Price Oracle System

## Overview

Phase 4 implements a sophisticated **multi-source price oracle** system that fetches cryptocurrency prices from multiple sources with intelligent fallback mechanisms. The system prioritizes data reliability and prevents price manipulation through TWAP (Time-Weighted Average Price) calculations.

---

## 🎯 Key Features

### ✅ Multi-Source Price Feeds
1. **Chainlink Price Feeds** (99% confidence) - On-chain, decentralized oracles
2. **Pool Reserves Calculation** (90% confidence) - AMM pool-based pricing
3. **CoinGecko API** (95% confidence) - Off-chain aggregated market data
4. **Database Cache** (70% confidence, decays over time) - Historical fallback
5. **Hardcoded Fallback** (30% confidence) - Last resort for major tokens

### 🔒 Security Features
- **TWAP Support**: Prevents flash loan price manipulation
- **TVL Filtering**: Only uses pools with TVL > $10k for price calculation
- **Price Age Validation**: Chainlink prices must be < 1 hour old
- **Confidence Scoring**: Each price source has a reliability score (0-1)

### ⚡ Performance Optimizations
- **Multi-layer Caching**: 2-5 minute cache per source
- **Batch Price Fetching**: Parallel requests for multiple tokens
- **Automatic Updates**: Edge function runs every 5 minutes via cron

---

## 🏗️ Architecture

### File Structure

```
src/
├── services/
│   ├── dex/
│   │   ├── unifiedPriceOracle.ts    # Main oracle coordinator
│   │   ├── poolService.ts            # Updated with real TVL/APY
│   │   └── swapService.ts            # Updated with price sources
│   └── web3/
│       └── chainlinkPriceFeeds.ts    # Chainlink integration
├── contracts/abis/
│   └── ChainlinkAggregatorV3.json    # Chainlink ABI
└── components/dex/
    └── DEXSwap.tsx                    # Shows price source in UI

supabase/functions/
└── update-prices/
    └── index.ts                       # Automated price update job
```

---

## 🔄 Price Fetching Flow

```mermaid
graph TD
    A[Request Token Price] --> B{Stablecoin?}
    B -->|Yes| C[Return $1.00]
    B -->|No| D{Check Cache}
    D -->|Hit| E[Return Cached]
    D -->|Miss| F[Try Chainlink]
    F -->|Success| G[Cache & Return 99% conf]
    F -->|Fail| H[Try Pool Reserves]
    H -->|Success| I[Cache & Return 90% conf]
    H -->|Fail| J[Try CoinGecko API]
    J -->|Success| K[Cache & Return 95% conf]
    J -->|Fail| L[Try Database]
    L -->|Success| M[Cache & Return 70% conf]
    L -->|Fail| N[Fallback Price 30% conf]
```

---

## 📘 Usage Examples

### Basic Price Fetching

```typescript
import { unifiedPriceOracle } from '@/services/dex/unifiedPriceOracle';

// Get price for a token
const ethPrice = await unifiedPriceOracle.getTokenPrice('ETH', 1);

console.log(ethPrice);
// Output:
// {
//   price: 3245.67,
//   source: 'chainlink',
//   confidence: 0.99,
//   timestamp: 1234567890,
//   metadata: { roundId: '12345' }
// }
```

### Batch Price Fetching

```typescript
const tokens = ['ETH', 'BTC', 'USDC'];
const prices = await unifiedPriceOracle.getBatchPrices(tokens, 1, provider);

prices.forEach((price, symbol) => {
  console.log(`${symbol}: $${price.price} from ${price.source}`);
});
```

### Calculate TWAP (Anti-Manipulation)

```typescript
// Get 1-hour Time-Weighted Average Price
const twap = await unifiedPriceOracle.getTWAP('ETH', 60);

if (twap) {
  console.log(`ETH TWAP (1h): $${twap.toFixed(2)}`);
}
```

### Force Specific Price Source

```typescript
// Prefer Chainlink
const price1 = await unifiedPriceOracle.getTokenPrice('ETH', 1, provider, 'chainlink');

// Prefer Pool Reserves
const price2 = await unifiedPriceOracle.getTokenPrice('WETH', 1, provider, 'pool');

// Prefer CoinGecko API
const price3 = await unifiedPriceOracle.getTokenPrice('DAI', 1, provider, 'api');
```

---

## 🌐 Chainlink Price Feeds

### Supported Networks

| Network          | Chain ID | Feeds Available |
|------------------|----------|-----------------|
| Ethereum Mainnet | 1        | ETH, BTC, USDC, USDT, DAI, LINK |
| Sepolia Testnet  | 11155111 | ETH, BTC, USDC, LINK |
| Polygon Mainnet  | 137      | ETH, BTC, USDC, USDT, DAI |
| BSC Mainnet      | 56       | ETH, BTC, USDC, USDT, DAI |

### Adding New Chainlink Feeds

Edit `src/services/web3/chainlinkPriceFeeds.ts`:

```typescript
const CHAINLINK_FEEDS: Record<number, Record<string, ChainlinkFeed>> = {
  1: { // Ethereum Mainnet
    'NEW_TOKEN/USD': { 
      address: '0xYourChainlinkFeedAddress', 
      decimals: 8, 
      description: 'NEW TOKEN / USD' 
    }
  }
};
```

Find feed addresses: https://docs.chain.link/data-feeds/price-feeds/addresses

---

## 💧 Pool Reserves Calculation

The oracle calculates prices from AMM pool reserves when Chainlink is unavailable:

```typescript
// For token0 in a pool
price_token0 = (reserve1 / reserve0) * price_token1

// For token1 in a pool
price_token1 = (reserve0 / reserve1) * price_token0
```

**Requirements:**
- Pool TVL must be > $10,000
- Base token (pair) must be a stablecoin or have known price
- Reserves must be non-zero

**Example:**
```
Pool: ETH/USDC
Reserve0 (ETH): 100
Reserve1 (USDC): 324,567
Base Price (USDC): $1.00

ETH Price = (324,567 / 100) * $1.00 = $3,245.67
```

---

## 🤖 Automated Price Updates

### Edge Function: `update-prices`

**Location:** `supabase/functions/update-prices/index.ts`

**Schedule:** Every 5 minutes via pg_cron

**What it does:**
1. Fetches all unique tokens from active pools
2. Gets prices from CoinGecko API (with rate limiting)
3. Updates `price_oracles` cache table
4. Saves to `price_history` for TWAP calculations
5. Recalculates TVL and APY for all pools

**Setup Cron Job:**

```sql
-- Run in Supabase SQL Editor
SELECT cron.schedule(
  'update-prices-job',
  '*/5 * * * *', -- Every 5 minutes
  $$
  SELECT net.http_post(
    url := 'https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/update-prices',
    headers := '{"Authorization": "Bearer YOUR_SERVICE_ROLE_KEY"}'::jsonb
  );
  $$
);
```

**Manual Trigger:**

```bash
curl -X POST \
  https://ugbpfywxmeiiouwjoowz.supabase.co/functions/v1/update-prices \
  -H "Authorization: Bearer YOUR_ANON_KEY"
```

---

## 📊 Real TVL & APY Calculations

### TVL Calculation

```typescript
// poolService.ts
const token0Price = await unifiedPriceOracle.getTokenPrice(token0Symbol, chainId);
const token1Price = await unifiedPriceOracle.getTokenPrice(token1Symbol, chainId);

const reserve0 = parseFloat(pool.reserve0);
const reserve1 = parseFloat(pool.reserve1);

const realTVL = (reserve0 * token0Price.price) + (reserve1 * token1Price.price);
```

### APY Calculation

```typescript
const volume24h = parseFloat(pool.volume_24h);
const feeRate = parseFloat(pool.fee_rate); // 0.003 = 0.3%

const dailyFees = volume24h * feeRate;
const yearlyFees = dailyFees * 365;

const realAPY = realTVL > 0 ? (yearlyFees / realTVL) * 100 : 0;
```

**Example:**
```
TVL: $1,000,000
24h Volume: $50,000
Fee Rate: 0.3%

Daily Fees = $50,000 * 0.003 = $150
Yearly Fees = $150 * 365 = $54,750
APY = ($54,750 / $1,000,000) * 100 = 5.48%
```

---

## 🎨 UI Integration

### Price Source Display

The DEX Swap component now shows where prices come from:

```typescript
// DEXSwap.tsx
{quote.priceSource && (
  <div className="flex justify-between items-center text-xs">
    <span>Price from</span>
    <span>
      {quote.priceSource === 'chainlink' ? '🔗 Chainlink' : 
       quote.priceSource === 'pool' ? '💧 Pool Reserves' :
       quote.priceSource === 'coingecko' ? '🦎 CoinGecko' : 
       quote.priceSource === 'database' ? '💾 Database' : '⚠️ Fallback'}
      ({(quote.priceConfidence * 100).toFixed(0)}% confidence)
    </span>
  </div>
)}
```

**Visual Indicators:**
- 🔗 **Chainlink**: Most reliable, on-chain
- 💧 **Pool Reserves**: Calculated from DEX liquidity
- 🦎 **CoinGecko**: Aggregated market data
- 💾 **Database**: Cached historical price
- ⚠️ **Fallback**: Emergency hardcoded price

---

## 🛡️ Error Handling & Fallbacks

### Graceful Degradation

The system **never fails** to return a price:

```typescript
try {
  // Try Chainlink
  const price = await chainlinkPriceService.getPrice(symbol, chainId, provider);
  if (price) return { price, source: 'chainlink', confidence: 0.99 };
} catch (error) {
  console.error('Chainlink failed, trying next source...');
}

// Continue through fallback chain...
```

### Price Age Validation

```typescript
// Chainlink prices must be < 1 hour old
const priceAge = now - updatedAt;
if (priceAge > 3600) {
  console.warn('Price too old, skipping Chainlink');
  return null;
}
```

### Confidence Decay

```typescript
// Database prices lose confidence over time
const age = now - priceTimestamp;
const confidence = Math.max(0.5, 0.70 - (age / 86400) * 0.1); // Decays over 24h
```

---

## 📈 Monitoring & Debugging

### Enable Detailed Logging

```typescript
// In unifiedPriceOracle.ts, all methods include console logs:
console.log(`✅ [Oracle] Chainlink price for ${symbol}: $${price.toFixed(2)}`);
console.log(`📊 [Oracle] No pools found for ${symbol}`);
console.log(`⚠️ [Oracle] Using fallback price for ${symbol}: $${price}`);
```

### Check Price Sources

```typescript
const ethPrice = await unifiedPriceOracle.getTokenPrice('ETH', 1);

console.log(`Source: ${ethPrice.source}`);
console.log(`Confidence: ${ethPrice.confidence * 100}%`);
console.log(`Timestamp: ${new Date(ethPrice.timestamp * 1000).toISOString()}`);
```

### Edge Function Logs

Check the `update-prices` function logs in Supabase Dashboard:

```
🔄 [Update Prices] Starting price update job...
📊 [Update Prices] Found 5 unique tokens: ["WETH", "USDC", "USDT", "DAI", "WBTC"]
✅ [Update Prices] WETH: $3245.67
✅ [Update Prices] USDC: $1.00
💾 [Update Prices] Saved 5 prices to history
📈 [Update Prices] Updated pool WETH/USDC: TVL=$1234567.89, APY=5.43%
✅ [Update Prices] Job completed: 5 prices updated
```

---

## 🚀 Performance Tips

### 1. Batch Price Requests

```typescript
// ❌ Bad: Sequential requests
for (const symbol of symbols) {
  await unifiedPriceOracle.getTokenPrice(symbol, chainId);
}

// ✅ Good: Parallel batch request
const prices = await unifiedPriceOracle.getBatchPrices(symbols, chainId, provider);
```

### 2. Use Caching Effectively

```typescript
// Prices are cached for 2 minutes by default
// Multiple calls within cache window are instant
const price1 = await unifiedPriceOracle.getTokenPrice('ETH', 1); // Fetches
const price2 = await unifiedPriceOracle.getTokenPrice('ETH', 1); // Cache hit!
```

### 3. Clear Cache When Needed

```typescript
// After deploying new pools or major network events
unifiedPriceOracle.clearCache();
chainlinkPriceService.clearCache();
```

---

## 🔧 Troubleshooting

### Issue: "No Chainlink feed available"

**Solution:** Check if the token has a Chainlink feed on your network. See supported feeds in `chainlinkPriceFeeds.ts`.

### Issue: "Pool TVL too low"

**Solution:** The pool has < $10k TVL. Prices will fallback to CoinGecko or database. Consider adding more liquidity.

### Issue: "Price is 0"

**Solution:** 
1. Check if token is in `TOKEN_ID_MAP` for CoinGecko
2. Verify pool reserves are non-zero
3. Check if Chainlink feed is active on your network

### Issue: "High price impact"

**Solution:** This is expected for low-liquidity pools. The oracle is working correctly - consider smaller trade sizes.

---

## 📚 Related Documentation

- [Chainlink Price Feeds](https://docs.chain.link/data-feeds/price-feeds)
- [CoinGecko API](https://www.coingecko.com/en/api/documentation)
- [Uniswap V2 Pricing](https://docs.uniswap.org/contracts/v2/concepts/advanced-topics/pricing)
- [TWAP Oracles](https://docs.uniswap.org/contracts/v2/concepts/core-concepts/oracles)

---

## ✅ Testing Checklist

- [ ] Chainlink prices fetch successfully with provider
- [ ] Pool reserve prices calculate correctly
- [ ] CoinGecko fallback works when Chainlink unavailable
- [ ] Database fallback works when API rate-limited
- [ ] TWAP calculation prevents manipulation
- [ ] Stablecoins always return $1.00
- [ ] Price source displays in DEX UI
- [ ] Edge function updates prices every 5 minutes
- [ ] TVL and APY calculate with real prices
- [ ] Confidence scores display correctly

---

## 🎯 Next Steps (Phase 5+)

- [ ] Multi-hop routing using price data
- [ ] Price charts using `price_history` table
- [ ] Alert system for abnormal price movements
- [ ] Cross-chain price arbitrage detection
- [ ] Historical APY/TVL analytics
- [ ] Price impact warnings for large swaps

---

**Phase 4 Complete! 🎉**

You now have a production-ready, multi-source price oracle system with:
- ✅ 5-layer fallback system
- ✅ Anti-manipulation TWAP
- ✅ Real-time TVL/APY calculations
- ✅ Transparent price sources
- ✅ Automated updates every 5 minutes
