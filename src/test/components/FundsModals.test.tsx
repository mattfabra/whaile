import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { AddFundsModal } from '@/components/onramp/AddFundsModal';
import { WithdrawFundsModal } from '@/components/offramp/WithdrawFundsModal';

const mocks = vi.hoisted(() => ({
  wallet: {
    walletAddress: 'So11111111111111111111111111111111111111112' as string | null,
    solBalance: 1.234567891,
    tokens: [
      { mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', amount: 8.270583, symbol: 'USDC' },
      { mint: 'unknown-mint', amount: 10000, symbol: 'USDC' },
    ],
    isBalanceReady: true,
  },
  copy: vi.fn().mockResolvedValue(undefined),
  fund: vi.fn(),
  start: vi.fn(),
}));
vi.mock('@/contexts/UnifiedWalletContext', () => ({ useUnifiedWallet: () => mocks.wallet }));
vi.mock('@privy-io/react-auth/solana', () => ({ useFundWallet: () => ({ fundWallet: mocks.fund }) }));
vi.mock('@/hooks/useMoonPayOfframp', () => ({ useMoonPayOfframp: () => ({ start: mocks.start, isOpening: false }) }));
vi.mock('@/hooks/useUsdBrlRate', () => ({ useUsdBrlRate: () => ({ rate: 5 }) }));
vi.mock('@/hooks/use-mobile', () => ({ useIsMobile: () => false }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: vi.fn().mockResolvedValue({ data: { configured: true } }) } } }));
vi.mock('@/components/onramp/PixBridgePanel', () => ({ PixBridgePanel: () => null }));

describe('funds modal wallet data', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.wallet.isBalanceReady = true;
    mocks.wallet.walletAddress = 'So11111111111111111111111111111111111111112';
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: mocks.copy } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => ({}) }));
  });

  it('copies the entire connected Solana address without starting an operation', async () => {
    render(<AddFundsModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar endereço da carteira Solana' }));
    await waitFor(() => expect(mocks.copy).toHaveBeenCalledWith('So11111111111111111111111111111111111111112'));
    expect(mocks.fund).not.toHaveBeenCalled();
  });

  it('shows all nine SOL decimal places from the actual free balance', () => {
    render(<WithdrawFundsModal open onOpenChange={vi.fn()} />);
    expect(screen.getByTestId('funds-sol-balance')).toHaveTextContent('1,234567891');
  });

  it('uses canonical USDC mint and preserves six decimal places, excluding spoofed symbols', () => {
    render(<WithdrawFundsModal open onOpenChange={vi.fn()} />);
    expect(screen.getByTestId('funds-usdc-balance')).toHaveTextContent('8,270583');
  });

  it('does not represent unread balances as available funds', () => {
    mocks.wallet.isBalanceReady = false;
    render(<WithdrawFundsModal open onOpenChange={vi.fn()} />);
    expect(screen.getByTestId('funds-sol-balance')).not.toHaveTextContent('1,234567891');
    expect(screen.getByTestId('funds-usdc-balance')).not.toHaveTextContent('8,270583');
  });

  it('never starts a withdrawal merely by choosing the MoonPay alternative', () => {
    render(<WithdrawFundsModal open onOpenChange={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'MoonPay' }));
    expect(mocks.start).not.toHaveBeenCalled();
  });
});