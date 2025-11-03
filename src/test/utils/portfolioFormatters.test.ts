import { describe, it, expect } from 'vitest';
import { formatBrazilianCurrency } from '@/components/portfolio/utils/portfolioFormatters';

describe('Portfolio Formatters', () => {
  describe('formatBrazilianCurrency', () => {
    it('should format positive values correctly', () => {
      expect(formatBrazilianCurrency(1000)).toBe('R$ 1.000,00');
      expect(formatBrazilianCurrency(1000000)).toBe('R$ 1.000.000,00');
    });

    it('should format negative values correctly', () => {
      expect(formatBrazilianCurrency(-1000)).toBe('-R$ 1.000,00');
    });

    it('should format zero correctly', () => {
      expect(formatBrazilianCurrency(0)).toBe('R$ 0,00');
    });

    it('should handle decimal values', () => {
      expect(formatBrazilianCurrency(1234.56)).toBe('R$ 1.234,56');
    });

    it('should handle very small values', () => {
      expect(formatBrazilianCurrency(0.01)).toBe('R$ 0,01');
    });
  });
});
