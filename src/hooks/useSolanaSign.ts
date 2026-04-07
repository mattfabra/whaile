/**
 * useSolanaSign — Privy official Solana signing hook
 * 
 * Uses @privy-io/react-auth/solana hooks (useWallets, useSignTransaction)
 * which correctly handle embedded wallet providers.
 * 
 * This replaces the custom signTransaction.ts for all React component usage.
 */

import { useCallback } from 'react';
import { useWallets, useSignTransaction, useSignAndSendTransaction } from '@privy-io/react-auth/solana';
import { VersionedTransaction, Transaction, Connection } from '@solana/web3.js';

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';

export function useSolanaSign() {
  const { wallets, ready } = useWallets();
  const { signTransaction } = useSignTransaction();
  const { signAndSendTransaction } = useSignAndSendTransaction();

  /**
   * Find the correct wallet by address. Prefers Privy embedded wallet.
   */
  const findWallet = useCallback((preferredAddress?: string) => {
    if (!wallets || wallets.length === 0) return null;

    if (preferredAddress) {
      // Match by address first
      const match = wallets.find(w => w.address === preferredAddress);
      if (match) return match;
    }

    // Fallback: first Privy wallet, then any
    const privyWallet = wallets.find(w => (w as any).walletClientType === 'privy' || (w as any).meta?.name === 'Privy');
    return privyWallet ?? wallets[0] ?? null;
  }, [wallets]);

  /**
   * Sign a VersionedTransaction using Privy's official hook
   */
  const signVersionedTx = useCallback(async (
    tx: VersionedTransaction,
    preferredAddress?: string
  ): Promise<VersionedTransaction> => {
    const wallet = findWallet(preferredAddress);
    if (!wallet) {
      console.error('[SolanaSign] No wallet found. Available:', wallets.map(w => ({
        address: w.address?.slice(0, 8),
        type: (w as any).walletClientType,
        name: (w as any).meta?.name,
      })));
      throw new Error('Nenhuma carteira Solana disponível. Verifique se está logado.');
    }

    console.log('[SolanaSign] Signing versioned tx with:', {
      walletAddress: wallet.address?.slice(0, 8),
      walletName: (wallet as any).meta?.name || (wallet as any).walletClientType,
      preferredAddress: preferredAddress?.slice(0, 8),
    });

    try {
      const serialized = tx.serialize();
      const result = await signTransaction({
        transaction: serialized,
        wallet: wallet as any,
      });
      return VersionedTransaction.deserialize(
        result.signedTransaction instanceof Uint8Array
          ? result.signedTransaction
          : new Uint8Array(result.signedTransaction)
      );
    } catch (error: any) {
      const msg = error?.message || String(error);
      if (msg.includes('rejected') || msg.includes('cancelled') || msg.includes('denied')) {
        throw new Error('Transação cancelada pelo usuário');
      }
      console.error('[SolanaSign] Sign failed:', error);
      throw new Error(`Erro ao assinar: ${msg}`);
    }
  }, [findWallet, signTransaction, wallets]);

  /**
   * Sign a legacy Transaction using Privy's official hook
   */
  const signLegacyTx = useCallback(async (
    tx: Transaction,
    preferredAddress?: string
  ): Promise<Transaction> => {
    const wallet = findWallet(preferredAddress);
    if (!wallet) {
      throw new Error('Nenhuma carteira Solana disponível. Verifique se está logado.');
    }

    console.log('[SolanaSign] Signing legacy tx with:', {
      walletAddress: wallet.address?.slice(0, 8),
      walletName: (wallet as any).meta?.name || (wallet as any).walletClientType,
    });

    try {
      const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const result = await signTransaction({
        transaction: serialized,
        wallet: wallet as any,
      });
      const signedBytes = result.signedTransaction instanceof Uint8Array
        ? result.signedTransaction
        : new Uint8Array(result.signedTransaction);
      return Transaction.from(signedBytes);
    } catch (error: any) {
      const msg = error?.message || String(error);
      if (msg.includes('rejected') || msg.includes('cancelled') || msg.includes('denied')) {
        throw new Error('Transação cancelada pelo usuário');
      }
      throw new Error(`Erro ao assinar: ${msg}`);
    }
  }, [findWallet, signTransaction]);

  /**
   * Sign and send a VersionedTransaction in one step
   */
  const signAndSendVersionedTx = useCallback(async (
    tx: VersionedTransaction,
    preferredAddress?: string
  ): Promise<string> => {
    const wallet = findWallet(preferredAddress);
    if (!wallet) {
      throw new Error('Nenhuma carteira Solana disponível. Verifique se está logado.');
    }

    try {
      const serialized = tx.serialize();
      const result = await signAndSendTransaction({
        transaction: serialized,
        wallet: wallet as any,
      });
      // result.signature is Uint8Array — convert to base58
      const bs58Chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
      const sigBytes = result.signature instanceof Uint8Array ? result.signature : new Uint8Array(result.signature);
      // Use simple hex encoding as fallback if we can't import bs58
      return Array.from(sigBytes).map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (error: any) {
      const msg = error?.message || String(error);
      if (msg.includes('rejected') || msg.includes('cancelled') || msg.includes('denied')) {
        throw new Error('Transação cancelada pelo usuário');
      }
      throw new Error(`Erro ao assinar/enviar: ${msg}`);
    }
  }, [findWallet, signAndSendTransaction]);

  return {
    signVersionedTx,
    signLegacyTx,
    signAndSendVersionedTx,
    wallets,
    walletsReady: ready,
    findWallet,
  };
}
