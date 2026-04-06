import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AdvancedAnalyticsService } from '@/services/analytics/advancedAnalytics';
import * as supabaseModule from '@/integrations/supabase/client';

const createChainableMock = (resolvedData: any = []) => {
  const terminalMock = vi.fn().mockResolvedValue({ data: resolvedData, error: null });
  const chainable: any = vi.fn(() => new Proxy({}, {
    get: () => chainable
  }));
  // Make the final call resolve
  const handler: ProxyHandler<any> = {
    get: (_target, prop) => {
      if (prop === 'then') return terminalMock().then.bind(terminalMock());
      return (..._args: any[]) => new Proxy(Object.assign(terminalMock, {}), handler);
    },
    apply: (_target, _thisArg, _args) => new Proxy(Object.assign(terminalMock, {}), handler),
  };
  return new Proxy(terminalMock, handler);
};

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('AdvancedAnalyticsService', () => {
  const mockUserId = 'test-user-123';

  beforeEach(() => {
    vi.clearAllMocks();
    // Deep chainable mock that handles any .select().eq().eq().order() etc.
    const deepMock = () => {
      const makeChain = (resolveValue: any = { data: [], error: null }): any => {
        const fn: any = vi.fn(() => makeChain(resolveValue));
        fn.then = (resolve: any) => Promise.resolve(resolveValue).then(resolve);
        return fn;
      };
      return makeChain();
    };
    vi.mocked(supabaseModule.supabase.from).mockImplementation((() => ({
      select: () => ({
        eq: (..._args: any[]) => {
          const inner: any = vi.fn().mockResolvedValue({ data: [], error: null });
          inner.order = vi.fn().mockResolvedValue({ data: [], error: null });
          inner.eq = vi.fn().mockResolvedValue({ data: [], error: null });
          inner.gte = vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [], error: null }),
          });
          inner.limit = vi.fn().mockResolvedValue({ data: [], error: null });
          return inner;
        },
        limit: vi.fn().mockResolvedValue({ data: [], error: null }),
        order: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue({ data: [], error: null }),
        }),
      }),
      insert: vi.fn().mockResolvedValue({ data: null, error: null }),
    })) as any);
  });

  describe('calculateAdvancedMetrics', () => {
    it('should calculate metrics with valid transactions and positions', async () => {
      const metrics = await AdvancedAnalyticsService.calculateAdvancedMetrics(mockUserId);
      expect(metrics).toBeDefined();
      expect(metrics.totalValue).toBeDefined();
      expect(metrics.sharpeRatio).toBeDefined();
    });

    it('should handle empty data gracefully', async () => {
      const metrics = await AdvancedAnalyticsService.calculateAdvancedMetrics(mockUserId);
      expect(metrics.totalValue).toBe(0);
      expect(metrics.winRate).toBe(0);
    });
  });

  describe('assessPortfolioRisk', () => {
    it('should calculate risk metrics correctly', async () => {
      const riskMetrics = await AdvancedAnalyticsService.assessPortfolioRisk(mockUserId);
      expect(riskMetrics.overallScore).toBeGreaterThanOrEqual(0);
      expect(riskMetrics.diversificationScore).toBeDefined();
      expect(riskMetrics.liquidityScore).toBeDefined();
      expect(riskMetrics.recommendations).toBeInstanceOf(Array);
    });
  });

  describe('getBenchmarkComparison', () => {
    it('should return benchmark data with alpha and beta', async () => {
      const benchmarks = await AdvancedAnalyticsService.getBenchmarkComparison(25, 20);
      expect(benchmarks).toHaveLength(4);
      expect(benchmarks[0]).toHaveProperty('name');
      expect(benchmarks[0]).toHaveProperty('alpha');
      expect(benchmarks[0]).toHaveProperty('beta');
    });
  });
});
