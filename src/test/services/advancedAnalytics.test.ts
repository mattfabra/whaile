import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AdvancedAnalyticsService } from '@/services/analytics/advancedAnalytics';
import * as supabaseModule from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

describe('AdvancedAnalyticsService', () => {
  const mockUserId = 'test-user-123';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('calculateAdvancedMetrics', () => {
    it('should calculate metrics with valid transactions and positions', async () => {
      const mockTransactions = [
        {
          id: '1',
          user_id: mockUserId,
          status: 'confirmed',
          from_amount: 100,
          to_amount: 110,
          created_at: new Date().toISOString(),
        },
      ];

      const mockPositions = [
        {
          id: '1',
          user_id: mockUserId,
          is_active: true,
          current_value: 1000,
          initial_value: 900,
        },
      ];

      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: mockTransactions,
              error: null,
            }),
            eq: vi.fn().mockResolvedValue({
              data: mockPositions,
              error: null,
            }),
          }),
        }),
      });

      vi.mocked(supabaseModule.supabase.from).mockImplementation(mockFrom as any);

      const metrics = await AdvancedAnalyticsService.calculateAdvancedMetrics(mockUserId);

      expect(metrics).toBeDefined();
      expect(metrics.totalValue).toBeGreaterThan(0);
      expect(metrics.totalReturn).toBeDefined();
      expect(metrics.sharpeRatio).toBeDefined();
    });

    it('should handle empty data gracefully', async () => {
      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            order: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
            eq: vi.fn().mockResolvedValue({
              data: [],
              error: null,
            }),
          }),
        }),
      });

      vi.mocked(supabaseModule.supabase.from).mockImplementation(mockFrom as any);

      const metrics = await AdvancedAnalyticsService.calculateAdvancedMetrics(mockUserId);

      expect(metrics.totalValue).toBe(0);
      expect(metrics.winRate).toBe(0);
    });
  });

  describe('assessPortfolioRisk', () => {
    it('should calculate risk metrics correctly', async () => {
      const mockPositions = [
        {
          id: '1',
          asset_symbol: 'BTC',
          current_value: 1000,
          position_type: 'staking',
        },
        {
          id: '2',
          asset_symbol: 'ETH',
          current_value: 500,
          position_type: 'liquidity',
        },
      ];

      const mockFrom = vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockResolvedValue({
            data: mockPositions,
            error: null,
          }),
        }),
      });

      vi.mocked(supabaseModule.supabase.from).mockImplementation(mockFrom as any);

      const riskMetrics = await AdvancedAnalyticsService.assessPortfolioRisk(mockUserId);

      expect(riskMetrics.overallScore).toBeGreaterThan(0);
      expect(riskMetrics.diversificationScore).toBeDefined();
      expect(riskMetrics.liquidityScore).toBeDefined();
      expect(riskMetrics.recommendations).toBeInstanceOf(Array);
    });
  });

  describe('getBenchmarkComparison', () => {
    it('should return benchmark data with alpha and beta', async () => {
      const portfolioReturn = 25;
      const portfolioVolatility = 20;

      const benchmarks = await AdvancedAnalyticsService.getBenchmarkComparison(
        portfolioReturn,
        portfolioVolatility
      );

      expect(benchmarks).toHaveLength(4);
      expect(benchmarks[0]).toHaveProperty('name');
      expect(benchmarks[0]).toHaveProperty('alpha');
      expect(benchmarks[0]).toHaveProperty('beta');
      expect(benchmarks[0].alpha).toBe(portfolioReturn - benchmarks[0].return);
    });
  });
});
