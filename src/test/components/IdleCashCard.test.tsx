import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IdleCashCard } from '@/components/alfred/WealthActionCards';
import { calculatePortfolioAnalytics, publishPortfolioAnalytics } from '@/services/alfred/portfolioAnalytics';

const mocks = vi.hoisted(() => ({ loading: false, mounts: vi.fn() }));
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: () => ({ address: 'test-wallet', isConnected: true, isLoadingBalance: mocks.loading }) }));
vi.mock('@/components/trading/preloadSwap', () => ({ preloadSwap: async () => ({ SwapDialog: ({ preselectedToken }: { preselectedToken: string }) => {
  React.useEffect(() => { mocks.mounts(preselectedToken); }, []);
  return <input aria-label="Valor de revisão" defaultValue="" />;
} }) }));
function Location() { const l = useLocation(); return <output data-testid="location">{l.pathname + l.search}</output>; }
const view = () => <MemoryRouter><IdleCashCard /><Location /></MemoryRouter>;
describe('idle cash review routing and persistence', () => {
  beforeEach(() => {
    mocks.loading = false; mocks.mounts.mockClear();
    publishPortfolioAnalytics('test-wallet', calculatePortfolioAnalytics([{ id: 'usdc', symbol: 'USDC', assetClass: 'stables', valueUsd: 100 }], 5));
  });
  it('USDY opens Real Yield, not Swap', () => {
    render(view()); fireEvent.click(screen.getAllByRole('button', { name: 'Revisar' })[0]);
    expect(screen.getByTestId('location').textContent).toBe('/earn?tab=realyield');
    expect(mocks.mounts).not.toHaveBeenCalled();
  });
  it.each([['SNDKx', 6], ['MUx', 5], ['BTC', 7]])('%s still opens Swap with the selected receive token', async (symbol, index) => {
    render(view()); fireEvent.click(screen.getAllByRole('button', { name: 'Revisar' })[index]);
    await waitFor(() => expect(mocks.mounts).toHaveBeenCalledWith(symbol));
    expect(screen.getByTestId('location').textContent).toBe('/');
  });
  it('does not remount an open review or erase input while wallet balances refresh', async () => {
    const result = render(view()); fireEvent.click(screen.getAllByRole('button', { name: 'Revisar' })[6]);
    const input = await screen.findByRole('textbox', { name: 'Valor de revisão' });
    fireEvent.change(input, { target: { value: '25' } });
    mocks.loading = true; result.rerender(view());
    expect(screen.getByRole('textbox', { name: 'Valor de revisão' })).toBe(input);
    mocks.loading = false; result.rerender(view());
    expect((screen.getByRole('textbox', { name: 'Valor de revisão' }) as HTMLInputElement).value).toBe('25');
    expect(mocks.mounts).toHaveBeenCalledTimes(1);
  });
});