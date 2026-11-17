import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RwaInvestModal } from '@/components/earn/rwa/RwaInvestModal';
import { USDC_MINT, availableUsdc, canInvestUsdc } from '@/components/earn/rwa/investBalance';

const state = vi.hoisted(() => ({ tokens: [] as { mint: string; amount: number }[], isConnected: true, isBalanceReady: true, isLoadingBalance: false }));
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: () => state }));
vi.mock('@/hooks/useUsdBrlRate', () => ({ useUsdBrlRate: () => ({ rate: 5 }) }));
vi.mock('@/utils/operationReceipt', () => ({ emitOperationReceipt: vi.fn() }));
vi.mock('@/components/ui/responsive-dialog', () => ({
  Dialog: ({ children }: any) => <div>{children}</div>, DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>, DialogTitle: ({ children }: any) => <h2>{children}</h2>, DialogDescription: ({ children }: any) => <p>{children}</p>,
}));

describe('RWA USDC confirmation eligibility', () => {
  beforeEach(() => { state.tokens = []; state.isBalanceReady = true; state.isLoadingBalance = false; });
  it('excludes other mints even when labelled USDC', () => {
    expect(availableUsdc([{ mint: USDC_MINT, amount: 12.5 }, { mint: 'spoof', amount: 999 }])).toBe(12.5);
  });
  it('rejects zero USDC balance', () => { expect(canInvestUsdc(1, 0, true)).toBe(false); });
  it('rejects a value above available USDC', () => { expect(canInvestUsdc(10.01, 10, true)).toBe(false); });
  it('allows the exact available USDC amount', () => { expect(canInvestUsdc(10, 10, true)).toBe(true); });
  it('rejects unread balances', () => { expect(canInvestUsdc(1, 10, false)).toBe(false); });
  it('rejects infinite input', () => { expect(canInvestUsdc(Infinity, 10, true)).toBe(false); });
  it('cannot invoke deposit through the slider with insufficient funds', () => {
    const deposit = vi.fn();
    render(<RwaInvestModal open onOpenChange={vi.fn()} title="USDY" product={{ deposit } as any} />);
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5' } });
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' });
    expect(deposit).not.toHaveBeenCalled();
  });
  it('retains the deposit callback and its entered USDC amount when funded', async () => {
    state.tokens = [{ mint: USDC_MINT, amount: 12.5 }];
    const deposit = vi.fn().mockResolvedValue({ success: true });
    render(<RwaInvestModal open onOpenChange={vi.fn()} title="USDY" product={{ deposit } as any} />);
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '7.5' } });
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'Enter' });
    await waitFor(() => expect(deposit).toHaveBeenCalledExactlyOnceWith(7.5));
  });
});