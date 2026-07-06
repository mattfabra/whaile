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

const SOLANA_RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=701d5521-920e-4e1f-81eb-6a1094eb85ef';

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
      // Snapshot any partial signatures already present (e.g. position keypair from Meteora SDK)
      // BEFORE serializing for Privy. Privy may strip or replace the signatures array, so we'll
      // re-apply these after the wallet returns.
      const partialSigSnapshot = tx.signatures
        .filter(s => s.signature && !s.signature.every(b => b === 0))
        .filter(s => !tx.feePayer || !s.publicKey.equals(tx.feePayer))
        .map(s => ({ publicKey: s.publicKey, signature: Buffer.from(s.signature as Uint8Array) }));

      console.log('[SolanaSign] Partial sigs to preserve:', partialSigSnapshot.map(s => s.publicKey.toBase58().slice(0, 8)));

      // Privy's useSignTransaction expects serialized bytes (Uint8Array), not the Transaction object.
      // Use requireAllSignatures:false so we can serialize even when only co-signers (e.g. position
      // keypair) have partially signed. Privy preserves the feePayer slot and adds its signature.
      const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
      const result = await signTransaction({
        transaction: serialized,
        wallet: wallet as any,
      });

      const signed = result.signedTransaction;
      let signedTx: Transaction;
      if (signed instanceof Transaction) {
        signedTx = signed;
      } else {
        const bytes = signed instanceof Uint8Array ? signed : new Uint8Array(signed as any);
        signedTx = Transaction.from(bytes);
      }

      // Re-apply preserved partial signatures if Privy dropped them during the round-trip.
      for (const { publicKey, signature } of partialSigSnapshot) {
        const slot = signedTx.signatures.find(s => s.publicKey.equals(publicKey));
        const isMissing = !slot?.signature || slot.signature.every(b => b === 0);
        if (isMissing) {
          console.log('[SolanaSign] Re-applying lost partial sig for', publicKey.toBase58().slice(0, 8));
          signedTx.addSignature(publicKey, signature);
        }
      }

      // Defensive validation: ensure feePayer signature is present and non-zero
      if (tx.feePayer) {
        const sig = signedTx.signatures.find(s => s.publicKey.equals(tx.feePayer!));
        if (!sig?.signature || sig.signature.every(b => b === 0)) {
          throw new Error('A carteira retornou uma assinatura inválida. Tente novamente.');
        }
      }

      // Note: we do NOT abort if a co-signer slot is missing here. The caller (e.g. Meteora
      // addLiquidityToPool) holds the co-signer keypair locally and will re-apply it if needed.
      // Our snapshot/replay above is best-effort defense only.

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

  /**
   * Validate that the signing pipeline is ready BEFORE starting any
   * transaction flow. This prevents the UI from showing "Processando"
   * toasts that hang because Privy/wallets haven't hydrated yet.
   *
   * Returns { ok: true } when a wallet matching `preferredAddress` (or any
   * wallet, when none is specified) is available and Privy hooks are loaded.
   * Otherwise returns a user-facing reason.
   */
  const validateSignReady = useCallback((preferredAddress?: string): { ok: true } | { ok: false; reason: string } => {
    if (!ready) {
      return { ok: false, reason: 'Carteira ainda inicializando. Aguarde alguns segundos e tente novamente.' };
    }
    if (!wallets || wallets.length === 0) {
      return { ok: false, reason: 'Nenhuma carteira Solana disponível. Faça login novamente.' };
    }
    if (typeof signTransaction !== 'function') {
      return { ok: false, reason: 'Provedor de assinatura indisponível. Recarregue a página e tente novamente.' };
    }
    const wallet = findWallet(preferredAddress);
    if (!wallet) {
      return { ok: false, reason: 'Carteira correspondente não encontrada. Reconecte sua carteira e tente novamente.' };
    }
    if (preferredAddress && wallet.address !== preferredAddress) {
      console.warn('[SolanaSign] validateSignReady: address mismatch — using fallback wallet', {
        requested: preferredAddress?.slice(0, 8),
        available: wallet.address?.slice(0, 8),
      });
    }
    return { ok: true };
  }, [ready, wallets, signTransaction, findWallet]);

  return {
    signVersionedTx,
    signLegacyTx,
    signAndSendVersionedTx,
    wallets,
    walletsReady: ready,
    findWallet,
    validateSignReady,
  };
}
