# Phase 19: Integrations & APIs - Real Price Data

## ✅ Implemented Features

### 1. **Multi-Source Price Aggregation**
- ✅ CoinGecko API integration
- ✅ Chainlink Price Feeds (decentralized oracles)
- ✅ The Graph Protocol (on-chain data)
- ✅ Intelligent price aggregation with confidence scoring
- ✅ Automatic fallback mechanisms
- ✅ Weighted average calculations

### 2. **CoinGecko Service** (`coingeckoService`)
- Real-time price data from CoinGecko API
- Historical price data (1h, 24h, 7d, 30d)
- Market data (market cap, volume, rankings)
- Trending coins
- Search functionality
- Request rate limiting and queuing
- Automatic caching (30s)

### 3. **Chainlink Service** (`chainlinkService`)
- Decentralized price feeds from Chainlink oracles
- Support for multiple networks (Ethereum, Polygon, BSC, Arbitrum)
- Batch price fetching
- Price freshness validation
- Custom feed configuration

### 4. **The Graph Service** (`theGraphService`)
- On-chain data from decentralized subgraphs
- Token and pair data
- Volume and liquidity metrics
- Support for major DEXs (Uniswap, Sushiswap, PancakeSwap, QuickSwap)
- Custom subgraph queries

### 5. **Price Aggregator** (`priceAggregator`)
- Multi-source price aggregation
- Confidence scoring system
- Weighted average calculations
- Price comparison across sources
- Spread analysis
- Automatic fallback handling

### 6. **Real-Time Prices Hook** (`useRealTimePrices`)
- Auto-refresh capability
- Multi-symbol support
- Network-aware pricing
- Configurable refresh intervals
- Error handling and retry logic
- Cache management

## 📁 File Structure

```
src/services/integrations/
├── coingeckoService.ts       # CoinGecko API integration
├── chainlinkService.ts        # Chainlink price feeds
├── theGraphService.ts         # The Graph protocol queries
└── priceAggregator.ts         # Multi-source aggregation

src/hooks/
└── useRealTimePrices.ts       # Real-time price management hook
```

## 🚀 Usage Examples

### Basic Price Fetching

```typescript
import { useRealTimePrice } from '@/hooks/useRealTimePrices';

function MyComponent() {
  const { 
    price, 
    priceValue, 
    isLoading, 
    error 
  } = useRealTimePrice('ETH', {
    autoRefresh: true,
    refreshInterval: 30000
  });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      <h3>ETH Price: ${priceValue?.toFixed(2)}</h3>
      <p>Source: {price?.primarySource}</p>
      <p>Confidence: {(price?.confidence * 100).toFixed(0)}%</p>
      <p>24h Change: {price?.change24h?.toFixed(2)}%</p>
    </div>
  );
}
```

### Multiple Tokens

```typescript
import { useRealTimePrices } from '@/hooks/useRealTimePrices';

function PriceList() {
  const { 
    prices, 
    isLoading, 
    refresh 
  } = useRealTimePrices({
    symbols: ['BTC', 'ETH', 'USDT', 'BNB'],
    autoRefresh: true,
    enableChainlink: true,
    enableCoinGecko: true
  });

  return (
    <div>
      {Array.from(prices.values()).map(price => (
        <div key={price.symbol}>
          <strong>{price.symbol}</strong>: ${price.price.toFixed(2)}
          <span>({price.primarySource})</span>
        </div>
      ))}
      <button onClick={refresh}>Refresh</button>
    </div>
  );
}
```

### Direct Service Usage

```typescript
import { priceAggregator } from '@/services/integrations/priceAggregator';

// Get aggregated price
const ethPrice = await priceAggregator.getAggregatedPrice('ETH', {
  enableChainlink: true,
  enableCoinGecko: true,
  chainId: 1,
  provider: ethersProvider,
  minConfidence: 0.8,
  useWeightedAverage: true
});

console.log('ETH Price:', ethPrice.price);
console.log('Sources:', ethPrice.sources);
console.log('Confidence:', ethPrice.confidence);

// Compare prices across sources
const comparison = await priceAggregator.comparePrices('BTC', config);
console.log('Spread:', comparison.spreadPercentage + '%');
console.log('Recommendation:', comparison.recommendation);

// Batch fetch
const prices = await priceAggregator.getBatchPrices(
  ['BTC', 'ETH', 'USDT'],
  config
);
```

### CoinGecko Service

```typescript
import { coingeckoService } from '@/services/integrations/coingeckoService';

// Get simple prices
const prices = await coingeckoService.getSimplePrices(['BTC', 'ETH']);

// Get detailed market data
const marketData = await coingeckoService.getMarketData(['BTC', 'ETH']);

// Get historical data
const history = await coingeckoService.getHistoricalData('BTC', 7);

// Search coins
const results = await coingeckoService.searchCoins('bitcoin');

// Get trending coins
const trending = await coingeckoService.getTrendingCoins();
```

### Chainlink Service

```typescript
import { chainlinkService } from '@/services/integrations/chainlinkService';
import { ethers } from 'ethers';

const provider = new ethers.BrowserProvider(window.ethereum);

// Get single price
const ethPrice = await chainlinkService.getPrice('ETH', 1, provider);
console.log('ETH/USD:', ethPrice?.price);

// Batch fetch
const prices = await chainlinkService.getBatchPrices(
  ['ETH', 'BTC', 'LINK'],
  1,
  provider
);

// Check feed availability
const hasEthFeed = chainlinkService.hasFeed('ETH', 1);

// Get available feeds
const feeds = chainlinkService.getAvailableFeeds(1);
```

### The Graph Service

```typescript
import { theGraphService } from '@/services/integrations/theGraphService';

// Get token data
const tokenData = await theGraphService.getTokenData(
  'uniswap-v2-mainnet',
  '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2' // WETH
);

// Get pair data
const pairData = await theGraphService.getPairData(
  'uniswap-v2-mainnet',
  '0xB4e16d0168e52d35CaCD2c6185b44281Ec28C9Dc' // USDC-ETH
);

// Get top tokens
const topTokens = await theGraphService.getTopTokens(
  'uniswap-v2-mainnet',
  10
);

// Custom query
const customData = await theGraphService.query('uniswap-v2-mainnet', {
  query: `
    query {
      pairs(first: 5, orderBy: reserveUSD, orderDirection: desc) {
        id
        token0 { symbol }
        token1 { symbol }
        reserveUSD
      }
    }
  `
});
```

## 🔧 Configuration

### Price Aggregator Config

```typescript
interface PriceAggregatorConfig {
  enableChainlink: boolean;      // Use Chainlink feeds
  enableCoinGecko: boolean;      // Use CoinGecko API
  chainId?: number;              // Blockchain network ID
  provider?: ethers.Provider;    // Ethers provider for on-chain calls
  minConfidence?: number;        // Minimum confidence threshold (0-1)
  useWeightedAverage?: boolean;  // Use weighted average vs best source
}
```

### Source Weights

```typescript
const sourceWeights = {
  chainlink: 1.0,    // Highest - decentralized oracle
  coingecko: 0.8,    // High - established API
  fallback: 0.5      // Lower - fallback sources
};
```

## 📊 Price Sources

### 1. **Chainlink (Highest Priority)**
- **Confidence:** 1.0 (if recent) / 0.8 (if older)
- **Weight:** 1.0
- **Update Frequency:** On-chain updates (varies by feed)
- **Pros:** Decentralized, tamper-proof, high reliability
- **Cons:** Limited token coverage, requires blockchain connection

### 2. **CoinGecko (High Priority)**
- **Confidence:** 0.9
- **Weight:** 0.8
- **Update Frequency:** ~30 seconds
- **Pros:** Extensive token coverage, market data, historical data
- **Cons:** Centralized API, rate limits

### 3. **The Graph (Data Enrichment)**
- **Use Case:** On-chain liquidity and volume data
- **Pros:** Decentralized, verifiable on-chain data
- **Cons:** Requires subgraph deployment, query complexity

## 🎯 Confidence Scoring

Prices are scored based on:
1. **Source Reliability:** Chainlink (1.0) > CoinGecko (0.9) > Others
2. **Data Freshness:** Recent prices have higher confidence
3. **Source Agreement:** Multiple sources agreeing increases confidence
4. **Spread Analysis:** Low spread between sources = higher confidence

```typescript
// Example confidence levels
{
  chainlink: 1.0,     // Fresh oracle data
  coingecko: 0.9,     // Recent API data
  aggregated: 0.95    // Multiple sources agree
}
```

## 🔄 Caching Strategy

### Multi-Layer Cache
1. **Service Level:** Each service caches its own results (30-60s)
2. **Aggregator Level:** Aggregated results cached (30s)
3. **Hook Level:** React state management with auto-refresh

### Cache Management
```typescript
// Clear all caches
priceAggregator.clearCache();

// Clear specific service
coingeckoService.clearCache();
chainlinkService.clearCache();
theGraphService.clearCache();

// Hook-level cache control
const { clearCache } = useRealTimePrices({ symbols: ['ETH'] });
clearCache();
```

## 🛡️ Error Handling

### Automatic Fallbacks
1. Try Chainlink (if enabled)
2. Fallback to CoinGecko (if enabled)
3. Use cached data (if available)
4. Throw error (if all sources fail)

### Error Recovery
```typescript
const { price, error, retry } = useRealTimePrice('ETH');

if (error) {
  return (
    <div>
      <p>Error: {error}</p>
      <button onClick={retry}>Retry</button>
    </div>
  );
}
```

## 📈 Performance Optimizations

### 1. Request Batching
```typescript
// Instead of multiple single requests
const eth = await getPrice('ETH');
const btc = await getPrice('BTC');

// Use batch fetching
const prices = await getBatchPrices(['ETH', 'BTC']);
```

### 2. Request Queuing
- Maximum 5 concurrent requests to CoinGecko
- Automatic queue management
- Prevents rate limiting

### 3. Smart Caching
- Cache duration based on volatility
- Automatic cache invalidation
- Memory-efficient storage

## 🌐 Supported Networks

### Chainlink Feeds Available On:
- ✅ Ethereum Mainnet (Chain ID: 1)
- ✅ Polygon (Chain ID: 137)
- ✅ BSC (Chain ID: 56)
- ✅ Arbitrum One (Chain ID: 42161)

### The Graph Subgraphs:
- ✅ Uniswap V2/V3 (Ethereum)
- ✅ Sushiswap (Ethereum)
- ✅ PancakeSwap (BSC)
- ✅ QuickSwap (Polygon)

## 🔮 Future Enhancements

### Phase 19 Extensions:
- [ ] CoinMarketCap integration
- [ ] 1inch price aggregation
- [ ] Binance API integration
- [ ] Kraken API integration
- [ ] Historical data analysis
- [ ] Price alerts and notifications
- [ ] Custom price feeds
- [ ] WebSocket real-time updates
- [ ] Price prediction models
- [ ] Arbitrage detection
- [ ] Gas price optimization
- [ ] Cross-exchange price comparison

### Additional Features:
- [ ] Tax reporting integration
- [ ] KYC/AML providers
- [ ] Fiat on-ramp services
- [ ] Payment processors
- [ ] Analytics platforms
- [ ] Social trading APIs

## 📚 Related Documentation

- [CoinGecko API Docs](https://www.coingecko.com/en/api/documentation)
- [Chainlink Price Feeds](https://docs.chain.link/data-feeds/price-feeds)
- [The Graph Documentation](https://thegraph.com/docs/)
- [Ethers.js Documentation](https://docs.ethers.org/)

## 🧪 Testing

### Test Price Aggregation
```typescript
// Test with console
import { priceAggregator } from '@/services/integrations/priceAggregator';

const testPrice = async () => {
  const price = await priceAggregator.getAggregatedPrice('ETH', {
    enableChainlink: true,
    enableCoinGecko: true
  });
  
  console.log('Price:', price.price);
  console.log('Sources:', price.sources);
  console.log('Confidence:', price.confidence);
};

testPrice();
```

### Check Source Availability
```typescript
import { chainlinkService } from '@/services/integrations/chainlinkService';

// Check available feeds
const feeds = chainlinkService.getAvailableFeeds(1);
console.log('Available Chainlink feeds:', feeds);

// Check specific feed
const hasEth = chainlinkService.hasFeed('ETH', 1);
console.log('ETH feed available:', hasEth);
```

## 🎉 Summary

Phase 19 provides a robust, multi-source price data infrastructure with:
- **Real-time prices** from multiple sources
- **Automatic fallbacks** for reliability
- **Confidence scoring** for data quality
- **Smart caching** for performance
- **Easy-to-use hooks** for React integration
- **Flexible configuration** for different use cases

All price data is now aggregated from real APIs with proper fallback mechanisms and confidence scoring!
