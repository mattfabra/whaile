import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { JupiterEarnCard } from '@/components/earn/rwa/JupiterEarnCard';
const mock = vi.hoisted(() => ({
  execute: vi.fn(), refresh: vi.fn(), reconcile: vi.fn(), address: 'fixture-wallet',
  position: { shares: '2000000', assets: '2400000', walletAssets: '5000000', annualRate: 5.2 },
}));
vi.mock('@/hooks/rwa/useJupiterEarn', () => ({ useJupiterEarn: () => ({ ...mock, loading: false, stale: false, busy: false, pending: null, error: null, readError: null }) }));
vi.mock('@/hooks/useUsdBrlRate', () => ({ useUsdBrlRate: () => ({ rate: 5 }) }));
vi.mock('@/services/crypto/priceHooks', () => ({ useCryptoPrices: () => ({ getPriceBySymbol: () => ({ price: 1 }) }) }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
// NumberFlow needs a real custom element; the live number is not under test here.
vi.mock('@/components/portfolio/LiveLendAmount', () => ({ LiveNumber: ({ value }: { value: number }) => <span>{value}</span>, useLiveAccrual: (v: number) => v }));
vi.mock('@/utils/operationReceipt', () => ({ emitOperationReceipt: vi.fn() }));
beforeEach(() => { vi.clearAllMocks(); mock.execute.mockResolvedValue({ success: true, txSignature: 'fixture' }); });
describe('Jupiter manual and chat review flow', () => {
  it('blocks confirmation above the wallet balance and allows it again after correction', async () => {
    render(<JupiterEarnCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Emprestar agora' }));
    fireEvent.change(screen.getByLabelText('Valor em USDC'), { target: { value: '6' } });
    expect((screen.getByRole('button', { name: 'Confirmar empréstimo' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar empréstimo' }));
    expect(mock.execute).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Valor em USDC'), { target: { value: '5' } });
    expect((screen.getByRole('button', { name: 'Confirmar empréstimo' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar empréstimo' }));
    await waitFor(() => expect(mock.execute).toHaveBeenCalledWith('deposit', '5'));
  });
  it('never executes a deposit merely by opening the review and passes exact user amount after confirmation', async () => {
    render(<JupiterEarnCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Emprestar agora' }));
    fireEvent.change(screen.getByLabelText('Valor em USDC'), { target: { value: '1,000001' } });
    expect(mock.execute).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar empréstimo' }));
    await waitFor(() => expect(mock.execute).toHaveBeenCalledWith('deposit', '1,000001'));
  });
  it('requires manual confirmation when a Jupiter chat event prepares partial withdrawal', async () => {
    render(<JupiterEarnCard />);
    act(() => window.dispatchEvent(new CustomEvent('alfred-open-rwa', { detail: { product: 'jupiter-earn-usdc-main', action: 'withdraw', amountUsdc: '0.5', fullWithdraw: false } })));
    expect(mock.execute).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar resgate' }));
    await waitFor(() => expect(mock.execute).toHaveBeenCalledWith('withdraw', '0.5'));
  });
  it('full withdrawal remains explicit and does not occur on the first click', async () => {
    render(<JupiterEarnCard />);
    fireEvent.click(screen.getByRole('button', { name: /^Resgatar$/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Resgatar tudo' }));
    expect(mock.execute).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar resgate' }));
    await waitFor(() => expect(mock.execute).toHaveBeenCalledWith('redeem', ''));
  });
  it('describes the Jupiter product with the live rate instead of the generic lending text', () => {
    render(<JupiterEarnCard />);
    expect(screen.getByText(/Empreste USDC \(dólar\) e receba até 5,2% ao ano\./)).toBeTruthy();
    expect(screen.queryByText(/Deposite suas moedas e receba rendimento todos os dias/)).toBeNull();
  });

  it('rejects invalid precision before any operation', async () => {
    render(<JupiterEarnCard />);
    fireEvent.click(screen.getByRole('button', { name: 'Emprestar agora' }));
    fireEvent.change(screen.getByLabelText('Valor em USDC'), { target: { value: '0.0000001' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar empréstimo' }));
    expect(mock.execute).not.toHaveBeenCalled();
  });
});