/**
 * Shared transaction signing utility for Renda Real hooks.
 * Tries Privy embedded wallet first, falls back to window.solana for external wallets.
 */
import { VersionedTransaction } from '@solana/web3.js';

const SOLANA_MAINNET_CHAIN = 'solana:mainnet';

const isPrivyStandardSolanaWallet = (wallet: any): boolean => {
  return Boolean(
    wallet?.type === 'solana' &&
    wallet?.walletClientType === 'privy' &&
    wallet?.address &&
    !wallet.address.startsWith('0x') &&
    typeof wallet?.provider?.signTransaction === 'function'
  );
};

const isStandardSolanaWallet = (wallet: any): boolean => {
  return Boolean(
    wallet?.type === 'solana' &&
    wallet?.address &&
    !wallet.address.startsWith('0x') &&
    typeof wallet?.provider?.signTransaction === 'function'
  );
};

const deserializeSignedTransaction = (signedTransaction: Uint8Array | ArrayLike<number>) => {
  const signedBytes = signedTransaction instanceof Uint8Array
    ? signedTransaction
    : new Uint8Array(signedTransaction);

  return VersionedTransaction.deserialize(signedBytes);
};

const signWithStandardWallet = async (
  tx: VersionedTransaction,
  wallet: any
): Promise<VersionedTransaction> => {
  const response = await wallet.provider.signTransaction({
    transaction: tx.serialize(),
    chain: SOLANA_MAINNET_CHAIN,
  });

  if (!response?.signedTransaction) {
    throw new Error('Privy não retornou a transação assinada');
  }

  return deserializeSignedTransaction(response.signedTransaction);
};

export const signVersionedTransaction = async (
  tx: VersionedTransaction,
  wallets: any[] // from useWallets()
): Promise<VersionedTransaction> => {
  // Case 1: Privy embedded wallet using the official Solana standard wallet API.
  // This path triggers the proper Privy authorization/confirmation flow.
  const privyStandardWallet = wallets?.find(isPrivyStandardSolanaWallet);
  if (privyStandardWallet) {
    console.log('[Sign] Signing via Privy Solana standard wallet:', privyStandardWallet.address);
    return await signWithStandardWallet(tx, privyStandardWallet);
  }

  // Case 2: Any connected Solana wallet exposed through Privy connectors (e.g. Phantom).
  const connectedSolanaWallet = wallets?.find(isStandardSolanaWallet);
  if (connectedSolanaWallet) {
    console.log('[Sign] Signing via connected Solana wallet:', connectedSolanaWallet.address);
    return await signWithStandardWallet(tx, connectedSolanaWallet);
  }

  // Case 3: Legacy Privy wallet shape fallback.
  const legacyPrivyWallet = wallets?.find(
    (w: any) => w.walletClientType === 'privy' && w.address && !w.address.startsWith('0x')
  );
  if (legacyPrivyWallet) {
    console.log('[Sign] Signing via legacy Privy wallet:', legacyPrivyWallet.address);

    try {
      if (typeof legacyPrivyWallet.connect === 'function') {
        await legacyPrivyWallet.connect();
      }
    } catch (connectErr) {
      console.warn('[Sign] Legacy Privy wallet connect step failed (may already be connected):', connectErr);
    }

    const provider = await legacyPrivyWallet.getProvider?.();
    if (provider?.signTransaction) {
      return await provider.signTransaction(tx);
    }
    if (typeof legacyPrivyWallet.signTransaction === 'function') {
      return await legacyPrivyWallet.signTransaction(tx);
    }
  }

  // Case 4: External wallet fallback available on window.solana.
  const externalProvider = (window as any).solana;
  if (externalProvider?.signTransaction) {
    console.log('[Sign] Signing via external wallet (window.solana)');
    return await externalProvider.signTransaction(tx);
  }

  throw new Error('Nenhuma carteira Solana disponível para assinatura');
};
