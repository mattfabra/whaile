import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SwapDialog } from '@/components/trading/SwapDialog';

const panel = vi.hoisted(() => vi.fn((_props: { initialToCrypto?: string; initialFromCrypto?: string }) => null));
vi.mock('@/components/trading/quick-trade/SwapPanel', () => ({ SwapPanel: panel }));
vi.mock('@/components/trading/quick-trade/TradingConfirmationDialog', () => ({ TradingConfirmationDialog: () => null }));
vi.mock('@/components/ui/responsive-dialog', () => ({
  Dialog: ({ children }: { children: React.ReactNode }) => children,
  DialogContent: ({ children }: { children: React.ReactNode }) => children,
  DialogHeader: ({ children }: { children: React.ReactNode }) => children,
  DialogTitle: ({ children }: { children: React.ReactNode }) => children,
}));

describe('chat card swap selection', () => {
  it.each(['XRP', 'TTWOx'])('opens the unified swap with %s on the receive side without starting confirmation', async (symbol) => {
    panel.mockClear();
    render(<SwapDialog open onOpenChange={() => {}} preselectedToken={symbol} />);
    expect(panel).not.toHaveBeenCalled();
    await waitFor(() => expect(panel).toHaveBeenCalledTimes(1));
    const props = panel.mock.calls[0]?.[0];
    expect(props).toMatchObject({ initialToCrypto: symbol });
    expect(props).not.toHaveProperty('initialFromCrypto');
  });
});