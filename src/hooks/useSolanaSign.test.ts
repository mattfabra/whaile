import { describe, expect, it, vi } from 'vitest';

vi.mock('@privy-io/react-auth/solana', () => ({
  useWallets: () => ({ wallets: [], ready: true }),
  useSignTransaction: () => ({ signTransaction: vi.fn() }),
  useSignAndSendTransaction: () => ({ signAndSendTransaction: vi.fn() }),
}));

import { privySignUiOptions } from './useSolanaSign';

const embedded = { walletClientType: 'privy' };
const phantom = { walletClientType: 'phantom', standardWallet: { isPrivyWallet: false } };

describe('privySignUiOptions', () => {
  it('hides the Privy prompt only for an embedded wallet after a whaile confirmation', () => {
    expect(privySignUiOptions(embedded, true)).toEqual({ options: { uiOptions: { showWalletUIs: false } } });
    expect(privySignUiOptions({ standardWallet: { isPrivyWallet: true } }, true)).toEqual({ options: { uiOptions: { showWalletUIs: false } } });
  });
  it('keeps the native prompt without a whaile confirmation', () => {
    expect(privySignUiOptions(embedded, false)).toEqual({});
  });
  it('never changes the prompt of an external wallet', () => {
    expect(privySignUiOptions(phantom, true)).toEqual({});
    expect(privySignUiOptions(null, true)).toEqual({});
  });
});
