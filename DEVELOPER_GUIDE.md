# DEX Developer Guide

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Code Organization

### Component Structure
```
src/components/dex/
├── Core Components
│   ├── DEXSwap.tsx           # Main swap interface
│   ├── LiquidityPools.tsx    # Pool management
│   ├── FarmingPools.tsx      # Yield farming
│   ├── GovernancePanel.tsx   # Governance UI
│   └── DEXAnalytics.tsx      # Analytics dashboard
├── Charts
│   ├── VolumeChart.tsx       # Trading volume visualization
│   ├── TVLChart.tsx          # Total Value Locked chart
│   └── PoolPerformanceChart.tsx  # Pool metrics
├── Analytics
│   ├── TopPools.tsx          # Top pools table
│   ├── RecentTradesTable.tsx # Live trades feed
│   └── LPProfitTracker.tsx   # LP position tracking
├── Dialogs
│   ├── AddLiquidityDialog.tsx
│   ├── RemoveLiquidityDialog.tsx
│   └── CreatePoolDialog.tsx
└── Utilities
    ├── SwapTooltips.tsx      # Helper tooltips
    └── TransactionHistory.tsx # Transaction list
```

### Service Layer
```
src/services/
├── dex/
│   ├── swapService.ts        # Swap operations
│   └── farmingService.ts     # Farming operations
├── contracts/
│   └── dexService.ts         # Smart contract interface
└── monitoring/
    ├── analyticsService.ts   # Event tracking
    └── performanceMonitor.ts # Performance metrics
```

## Best Practices

### 1. Component Design

**Keep components focused:**
```typescript
// ❌ Bad - Too many responsibilities
const DEXPage = () => {
  // Swap logic
  // Liquidity logic
  // Farming logic
  // Analytics logic
  // ... 500+ lines
};

// ✅ Good - Single responsibility
const DEXSwap = () => {
  // Only swap logic
};
const LiquidityPools = () => {
  // Only liquidity logic
};
```

**Use proper state management:**
```typescript
// ✅ Local state for UI
const [isOpen, setIsOpen] = useState(false);

// ✅ Custom hooks for business logic
const { executeSwap, loading } = useDEXTransactions();

// ✅ Context for shared state
const { walletAddress } = useWallet();
```

### 2. Performance Optimization

**React.memo for expensive renders:**
```typescript
export const PoolCard = React.memo(({ pool }: PoolCardProps) => {
  // Complex rendering logic
}, (prevProps, nextProps) => {
  // Custom comparison
  return prevProps.pool.id === nextProps.pool.id &&
         prevProps.pool.reserve0 === nextProps.pool.reserve0;
});
```

**useMemo for expensive calculations:**
```typescript
const filteredPools = useMemo(() => {
  return pools
    .filter(pool => pool.isActive)
    .sort((a, b) => b.tvl - a.tvl);
}, [pools]); // Only recalculate when pools change
```

**useCallback for function references:**
```typescript
const handleSwap = useCallback(async () => {
  await executeSwap(tokenIn, tokenOut, amount);
}, [tokenIn, tokenOut, amount, executeSwap]);
```

**Lazy loading for routes:**
```typescript
const DEXAnalytics = lazy(() => import('./components/dex/DEXAnalytics'));

<Suspense fallback={<LoadingSpinner />}>
  <DEXAnalytics />
</Suspense>
```

### 3. Error Handling

**Use error boundaries:**
```typescript
<ErrorBoundary fallback={<ErrorFallback />}>
  <DEXSwap />
</ErrorBoundary>
```

**Consistent error handling:**
```typescript
import { handleError } from '@/utils/errorHandler';

try {
  await executeSwap();
} catch (error) {
  handleError(error, 'executeSwap', true); // Shows toast
}
```

**User-friendly error messages:**
```typescript
// ❌ Bad
toast.error('Error: Pool not found');

// ✅ Good
toast.error('This trading pair is not available. Please try different tokens.');
```

### 4. Type Safety

**Define interfaces:**
```typescript
interface LiquidityPool {
  id: string;
  token0: TokenInfo;
  token1: TokenInfo;
  reserve0: string;
  reserve1: string;
  tvl: number;
  apy: number;
}
```

**Use discriminated unions:**
```typescript
type TransactionStatus = 
  | { type: 'pending' }
  | { type: 'success'; txHash: string }
  | { type: 'failed'; error: string };
```

**Avoid `any`:**
```typescript
// ❌ Bad
const handleData = (data: any) => { ... };

// ✅ Good
const handleData = (data: SwapQuote) => { ... };
```

### 5. Monitoring & Analytics

**Track important events:**
```typescript
import { analyticsService } from '@/services/monitoring/analyticsService';

// Track swap
analyticsService.trackSwapCompleted(
  tokenIn,
  tokenOut,
  amountIn,
  amountOut,
  txHash
);

// Track errors
analyticsService.trackError(
  errorMessage,
  errorStack,
  'executeSwap'
);

// Track performance
performanceMonitor.measureAsync(
  'loadPools',
  async () => await fetchPools(),
  'data_fetch'
);
```

**Monitor performance:**
```typescript
import { performanceMonitor } from '@/services/monitoring/performanceMonitor';

// Measure async operations
const data = await performanceMonitor.measureAsync(
  'fetchPoolData',
  () => supabase.from('pools').select('*'),
  'database'
);

// Measure sync operations
const result = performanceMonitor.measureSync(
  'calculateRewards',
  () => complexCalculation(),
  'calculation'
);
```

## Testing

### Unit Tests

```typescript
// services/dex/swapService.test.ts
import { swapService } from './swapService';

describe('swapService', () => {
  it('should calculate swap quote correctly', async () => {
    const quote = await swapService.getSwapQuote('ETH', 'USDT', '1');
    
    expect(quote).toBeDefined();
    expect(quote?.amountOut).toBeGreaterThan(0);
    expect(quote?.priceImpact).toBeLessThan(100);
  });
  
  it('should handle invalid token pairs', async () => {
    const quote = await swapService.getSwapQuote('INVALID', 'TOKEN', '1');
    expect(quote).toBeNull();
  });
});
```

### Integration Tests

```typescript
// components/dex/DEXSwap.test.tsx
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DEXSwap } from './DEXSwap';

describe('DEXSwap', () => {
  it('should render swap interface', () => {
    render(<DEXSwap />);
    
    expect(screen.getByText('From')).toBeInTheDocument();
    expect(screen.getByText('To')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /swap/i })).toBeInTheDocument();
  });
  
  it('should fetch quote when amount changes', async () => {
    render(<DEXSwap />);
    
    const input = screen.getByPlaceholderText('0.0');
    fireEvent.change(input, { target: { value: '1' } });
    
    await waitFor(() => {
      expect(screen.getByText(/expected output/i)).toBeInTheDocument();
    });
  });
});
```

## Debugging

### Console Logging Strategy

```typescript
// Use consistent prefixes
console.log('[SWAP] Initiating swap...', { tokenIn, tokenOut, amount });
console.error('[SWAP] Error:', error);
console.warn('[SWAP] High price impact detected:', priceImpact);

// In production, use analytics instead
if (process.env.NODE_ENV === 'development') {
  console.log('[DEBUG]', data);
}
```

### Common Issues

**Issue: Reserves not updating**
```typescript
// Check if transaction succeeded
console.log('[DEBUG] Transaction result:', result);

// Check pool data before/after
const poolBefore = await getPool(poolId);
console.log('[DEBUG] Pool before swap:', poolBefore);
// ... execute swap
const poolAfter = await getPool(poolId);
console.log('[DEBUG] Pool after swap:', poolAfter);
```

**Issue: Quote calculation incorrect**
```typescript
// Verify input values
console.log('[DEBUG] Quote calculation:', {
  reserve0,
  reserve1,
  amountIn,
  k: reserve0 * reserve1
});

// Check formula
const expectedOut = (reserve1 * amountIn) / (reserve0 + amountIn);
console.log('[DEBUG] Expected output:', expectedOut);
```

## Deployment

### Pre-deployment Checklist

- [ ] All tests passing
- [ ] No TypeScript errors
- [ ] No console errors in production build
- [ ] Performance metrics acceptable
- [ ] Analytics tracking working
- [ ] Error handling comprehensive
- [ ] Loading states implemented
- [ ] Mobile responsive
- [ ] Accessibility checked

### Build Optimization

```bash
# Analyze bundle size
npm run build -- --analyze

# Check for circular dependencies
npm run check-circular

# Audit dependencies
npm audit
```

### Environment Variables

```env
# Production
VITE_SUPABASE_URL=your_production_url
VITE_SUPABASE_ANON_KEY=your_production_key

# Feature Flags
VITE_ENABLE_REAL_DEX=true
VITE_ENABLE_ANALYTICS=true
```

## Contributing

### Code Style

- Use TypeScript for type safety
- Follow ESLint rules
- Use Prettier for formatting
- Write meaningful commit messages
- Keep functions small and focused
- Document complex logic
- Add JSDoc comments for public APIs

### Pull Request Process

1. Create feature branch from `main`
2. Write tests for new features
3. Update documentation
4. Run linting and tests
5. Create PR with clear description
6. Request code review
7. Address review comments
8. Squash commits before merging

## Support

- **Documentation:** [DEX_DOCUMENTATION.md](./DEX_DOCUMENTATION.md)
- **Issues:** Report on GitHub
- **Discord:** Join Lovable community
- **Email:** support@lovable.dev
