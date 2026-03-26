/**
 * Shared transaction signing utility for Renda Real hooks.
 * Tries Privy embedded wallet first, falls back to window.solana for external wallets.
 */
import { VersionedTransaction } from '@solana/web3.js';

export const signVersionedTransaction = async (
  tx: VersionedTransaction,
  wallets: any[] // from useWallets()
): Promise<VersionedTransaction> => {
  // Case 1: Privy embedded wallet (Whaile Wallet)
  const privyWallet = wallets?.find(
    (w: any) => w.walletClientType === 'privy' && w.address && !w.address.startsWith('0x')
  );
  if (privyWallet) {
    console.log('[Sign] Signing via Privy embedded wallet');
    const provider = await (privyWallet as any).getProvider();
    if (provider?.signTransaction) {
      return await provider.signTransaction(tx);
    }
    if ((privyWallet as any).signTransaction) {
      return await (privyWallet as any).signTransaction(tx);
    }
  }

  // Case 2: External wallet (Phantom, Solflare, Backpack)
  const externalProvider = (window as any).solana;
  if (externalProvider?.signTransaction) {
    console.log('[Sign] Signing via external wallet (window.solana)');
    return await externalProvider.signTransaction(tx);
  }

  throw new Error('Nenhuma carteira disponível para assinatura');
};
