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
import bs58 from 'bs58';

/**
 * Normalize Privy/wallet errors into clear, user-facing messages.
 */
function normalizeWalletError(error: any): Error {
  const raw = error?.message || error?.cause?.message || String(error);
  const lower = raw.toLowerCase();

  if (
    lower.includes('user exited the modal') ||
    lower.includes('rejected') ||
    lower.includes('cancelled') ||
    lower.includes('canceled') ||
    lower.includes('denied') ||
    lower.includes('user closed')
  ) {
    return new Error('Operação cancelada. Toque em "Confirmar" no modal da carteira para concluir o resgate.');
  }
  if (lower.includes('failed to connect to wallet') || lower.includes('not connected')) {
    return new Error('Falha ao conectar com a carteira. Saia da conta e entre novamente, depois tente o resgate de novo.');
  }
  if (lower.includes('insufficient')) {
    return new Error('Saldo insuficiente para cobrir a taxa da rede (~0.01 SOL).');
  }
  return new Error(`Erro ao assinar: ${raw}`);
}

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
      // Pass the VersionedTransaction object directly — Privy's SDK handles serialization
      // internally and preserves signer slots correctly.
      const result = await signTransaction({
        transaction: tx as any,
        wallet: wallet as any,
      });
      const signed = (result as any).signedTransaction;
      if (signed instanceof VersionedTransaction) return signed;
      const bytes = signed instanceof Uint8Array ? signed : new Uint8Array(signed);
      return VersionedTransaction.deserialize(bytes);
    } catch (error: any) {
      console.error('[SolanaSign] Sign failed:', error);
      throw normalizeWalletError(error);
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
      // Pass the Transaction object directly to Privy. Serializing manually with
      // requireAllSignatures:false zeroes-out the signer slot and the wallet returns
      // a tx whose signer pubkey becomes the all-zeros placeholder (1111...112),
      // breaking the subsequent .serialize() call with "Missing signature".
      const result = await signTransaction({
        transaction: tx as any,
        wallet: wallet as any,
      });
      const signed = (result as any).signedTransaction;
      let signedTx: Transaction;
      if (signed instanceof Transaction) {
        signedTx = signed;
      } else {
        const bytes = signed instanceof Uint8Array ? signed : new Uint8Array(signed);
        signedTx = Transaction.from(bytes);
      }

      // Defensive: ensure the feePayer signature came back non-zero
      if (tx.feePayer) {
        const sig = signedTx.signatures.find(s => s.publicKey.equals(tx.feePayer!));
        if (!sig?.signature || sig.signature.every(b => b === 0)) {
          throw new Error('A carteira retornou uma assinatura inválida. Tente novamente.');
        }
      }

      return signedTx;
    } catch (error: any) {
      console.error('[SolanaSign] Legacy sign failed:', error);
      throw normalizeWalletError(error);
    }
  }, [findWallet, signTransaction]);

  /**
   * Sign and send a VersionedTransaction in one step.
   * Returns the txId as base58 (Solana standard).
   * Preferred path on mobile: avoids the Privy preview modal that can fail to connect.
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
      const sigBytes = result.signature instanceof Uint8Array
        ? result.signature
        : new Uint8Array(result.signature);
      return bs58.encode(sigBytes);
    } catch (error: any) {
      console.error('[SolanaSign] SignAndSend failed:', error);
      throw normalizeWalletError(error);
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
