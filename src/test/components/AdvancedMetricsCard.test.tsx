import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { AdvancedMetricsCard } from '@/components/analytics/AdvancedMetricsCard';

describe('AdvancedMetricsCard', () => {
  const mockProps = {
    totalValue: 10000,
    totalReturn: 1000,
    totalReturnPercentage: 10,
    sharpeRatio: 1.5,
    volatility: 15,
    maxDrawdown: 5,
    winRate: 65,
    profitFactor: 2.5,
    avgWin: 150,
    avgLoss: 50,
    bestDay: { date: '2025-01-01', return: 5 },
    worstDay: { date: '2025-01-02', return: -3 },
    totalTrades: 20,
    successfulTrades: 13,
  };

  it('should render all metrics', () => {
    const { getByText } = render(<AdvancedMetricsCard {...mockProps} />);
    expect(getByText('Valor Total')).toBeDefined();
    expect(getByText('Sharpe Ratio')).toBeDefined();
    expect(getByText('Taxa de Acerto')).toBeDefined();
  });

  it('should display total value formatted', () => {
    const { container } = render(<AdvancedMetricsCard {...mockProps} />);
    // The value should contain 10.000 (pt-BR formatting)
    expect(container.textContent).toContain('10.000');
  });

  it('should show win rate percentage correctly', () => {
    const { getByText } = render(<AdvancedMetricsCard {...mockProps} />);
    expect(getByText('65.0%')).toBeDefined();
  });

  it('should display Sharpe Ratio value', () => {
    const { getByText } = render(<AdvancedMetricsCard {...mockProps} />);
    expect(getByText('1.50')).toBeDefined();
  });
});
