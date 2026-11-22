import { describe, expect, it, vi } from 'vitest';
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
import { formatPortfolioHistoryLabel } from '@/hooks/usePortfolioValueHistory';
describe('90D dates identify individual actual samples', () => {
  it('distinguishes every day within the same month, retaining day, month and year', () => {
    const first = formatPortfolioHistoryLabel(new Date('2026-11-01T00:00:00Z'), 90);
    const next = formatPortfolioHistoryLabel(new Date('2026-11-02T00:00:00Z'), 90);
    expect(first).not.toBe(next);
    expect(first).toContain('01');
    expect(next).toContain('02');
    expect(first).toContain('nov');
    expect(first).toContain('26');
  });
});