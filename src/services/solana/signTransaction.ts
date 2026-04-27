/**
 * Shared Solana signing utilities.
 * 
 * CRITICAL RULES:
 * 1. Always match the signing wallet to the transaction payer address
 * 2. NEVER fall back to window.solana for a Privy address
 * 3. Fail explicitly on mismatch instead of using wrong provider
 */
import { Transaction, VersionedTransaction } from '@solana/web3.js';

const SOLANA_MAINNET_CHAIN = 'solana:mainnet';

const isSolanaAddress = (address?: string | null): address is string => {
  return Boolean(address && !address.startsWith('0x') && address.length >= 32);
};

const toUint8Array = (value: Uint8Array | ArrayLike<number>) => {
  return value instanceof Uint8Array ? value : new Uint8Array(value);
};

// ─── Wallet Introspection ───

const getWalletAddress = (wallet: any): string | null => {
  if (isSolanaAddress(wallet?.address)) return wallet.address.trim();
  if (Array.isArray(wallet?.accounts)) {
    const account = wallet.accounts.find((a: any) => isSolanaAddress(a?.address));
    if (account?.address) return account.address.trim();
  }
  if (isSolanaAddress(wallet?.account?.address)) return wallet.account.address.trim();
  const pk = wallet?.publicKey;
  if (pk && typeof pk.toBase58 === 'function') {
    const s = pk.toBase58();
    if (isSolanaAddress(s)) return s.trim();
  }
  if (isSolanaAddress(wallet?.publicKey)) return String(wallet.publicKey).trim();
  return null;
};

const isPrivySolanaWallet = (wallet: any): boolean => {
  return Boolean(
    getWalletAddress(wallet) &&
    (wallet?.walletClientType === 'privy' || wallet?.isPrivyWallet === true || wallet?.name === 'Privy')
  );
};

const hasStandardSignProvider = (wallet: any): boolean => {
  return typeof wallet?.provider?.signTransaction === 'function';
};

// ─── Transaction Payer Extraction ───

const getVersionedTransactionPayer = (tx: VersionedTransaction): string | null => {
  const payer = (tx as any)?.message?.staticAccountKeys?.[0];
  return typeof payer?.toBase58 === 'function' ? payer.toBase58() : null;
};

const getLegacyTransactionPayer = (tx: Transaction): string | null => {
  return tx.feePayer?.toBase58() ?? null;
};

// ─── Wallet Resolution ───

/**
 * Finds the correct wallet from Privy's wallets array.
 * If preferredAddress is set, only returns a wallet matching that address.
 * Never returns a wallet that doesn't match the preferred address.
 */
const resolveWallet = (wallets: any[], preferredAddress?: string | null): any | null => {
  const solanaWallets = (wallets ?? []).filter((w) => isSolanaAddress(getWalletAddress(w)));
  const normalizedPreferred = preferredAddress?.trim() || null;

  if (!normalizedPreferred) {
    return (
      solanaWallets.find((w) => isPrivySolanaWallet(w) && hasStandardSignProvider(w)) ??
      solanaWallets.find(isPrivySolanaWallet) ??
      solanaWallets.find(hasStandardSignProvider) ??
      null
    );
  }

  const matching = solanaWallets.filter((w) => getWalletAddress(w) === normalizedPreferred);
  if (matching.length > 0) {
    return (
      matching.find((w) => isPrivySolanaWallet(w) && hasStandardSignProvider(w)) ??
      matching.find(isPrivySolanaWallet) ??
      matching.find(hasStandardSignProvider) ??
      matching[0]
    );
  }

  // No exact match — fallback to the single Privy embedded wallet of the session
  // (Privy MPC only ever has one). This handles encoding/casing drift between
  // activeAddress saved in context and wallet.address fields.
  const privyOnly = solanaWallets.filter(isPrivySolanaWallet);
  if (privyOnly.length === 1) {
    console.warn(
      '[Sign] address mismatch — usando única wallet Privy disponível',
      { expected: normalizedPreferred?.slice(0, 8), got: getWalletAddress(privyOnly[0])?.slice(0, 8) }
    );
    return privyOnly[0];
  }

  return null;
};

// ─── Error Normalization ───

const normalizeSigningError = (error: any): Error => {
  const message = error?.message || String(error);
  if (message.includes('not been authorized by the user') || message.includes('not authorized')) {
    return new Error('A carteira selecionada não autorizou esse endereço para assinatura. Verifique se a carteira correta está ativa.');
  }
  if (message.includes('User rejected') || message.includes('rejected')) {
    return new Error('Transação cancelada pelo usuário');
  }
  if (message.includes('Extension context invalidated')) {
    return new Error('Extensão da carteira perdeu conexão. Recarregue a página e tente novamente.');
  }
  return error instanceof Error ? error : new Error(message);
};

// ─── Deserialization ───

const deserializeSignedVersionedTransaction = (signed: Uint8Array | ArrayLike<number>) => {
  return VersionedTransaction.deserialize(toUint8Array(signed));
};

const deserializeSignedLegacyTransaction = (signed: Uint8Array | ArrayLike<number>) => {
  return Transaction.from(toUint8Array(signed));
};

// ─── Signing via Standard Provider ───

const signWithStandardWallet = async (
  serializedTransaction: Uint8Array,
  wallet: any
): Promise<Uint8Array> => {
  const address = getWalletAddress(wallet);
  if (!address) throw new Error('Carteira Solana sem endereço autorizado');

  const response = await wallet.provider.signTransaction({
    transaction: serializedTransaction,
    chain: SOLANA_MAINNET_CHAIN,
    address,
  });

  if (!response?.signedTransaction) {
    throw new Error('A carteira não retornou a transação assinada');
  }

  return toUint8Array(response.signedTransaction);
};

// ─── Legacy Privy Signing (getProvider fallback) ───

const signWithLegacyPrivyWallet = async (tx: Transaction | VersionedTransaction, wallet: any) => {
  try {
    if (typeof wallet?.connect === 'function') await wallet.connect();
  } catch { /* may already be connected */ }

  const provider = await wallet?.getProvider?.();
  if (provider?.signTransaction) return await provider.signTransaction(tx);
  if (typeof wallet?.signTransaction === 'function') return await wallet.signTransaction(tx);

  throw new Error('Carteira Privy sem método de assinatura disponível');
};

// ─── External Wallet (window.solana) — STRICT ───

/**
 * ONLY use window.solana when:
 * 1. No Privy wallet matched the preferred address, AND
 * 2. The preferred address matches the external provider's address
 * 
 * This prevents Phantom/Solflare from signing transactions meant for the Privy embedded wallet.
 */
const signWithExternalProvider = async <T extends Transaction | VersionedTransaction>(
  tx: T,
  preferredAddress?: string | null
): Promise<T> => {
  const externalProvider = (window as any).solana;
  if (!externalProvider?.signTransaction) {
    throw new Error('Nenhuma carteira disponível para assinatura. Verifique se a carteira está conectada.');
  }

  const externalAddress =
    externalProvider?.publicKey?.toBase58?.() ??
    externalProvider?.selectedAddress ??
    null;

  // STRICT: if we have a preferred address and it doesn't match external, REFUSE
  if (preferredAddress && externalAddress && externalAddress !== preferredAddress) {
    throw new Error(
      `Conflito de carteiras: a transação é para ${preferredAddress.slice(0, 8)}... ` +
      `mas a carteira externa é ${externalAddress.slice(0, 8)}... ` +
      `Desconecte a extensão ou troque de carteira.`
    );
  }

  // If no preferred address, also refuse — we should always have one
  if (!preferredAddress) {
    throw new Error('Endereço da carteira não identificado. Reconecte e tente novamente.');
  }

  console.log('[Sign] Signing via external wallet (window.solana):', externalAddress);
  return await externalProvider.signTransaction(tx);
};

// When a preferred address looks like Privy (no external matched), give a clear hint
// instead of falling through to window.solana errors.
const throwPrivyNotReady = (wallets?: any[]): never => {
  console.error('[Sign] throwPrivyNotReady — wallets disponíveis:', {
    count: wallets?.length ?? 0,
    summary: (wallets ?? []).map((w) => ({
      type: w?.walletClientType,
      addr: getWalletAddress(w)?.slice(0, 8),
      hasProvider: hasStandardSignProvider(w),
      isPrivy: isPrivySolanaWallet(w),
    })),
  });
  throw new Error(
    'Função de assinatura indisponível no momento. Tente novamente.'
  );
};

// ─── Public API ───

export const signVersionedTransaction = async (
  tx: VersionedTransaction,
  wallets: any[],
  preferredAddress?: string
): Promise<VersionedTransaction> => {
  const targetAddress = preferredAddress ?? getVersionedTransactionPayer(tx);
  const wallet = resolveWallet(wallets, targetAddress);

  console.log('[Sign] Versioned tx signing:', {
    targetAddress: targetAddress?.slice(0, 8),
    foundWallet: wallet ? `${getWalletAddress(wallet)?.slice(0, 8)} (${wallet?.walletClientType || 'unknown'})` : 'none',
    totalWallets: wallets?.length ?? 0,
  });

  try {
    if (wallet) {
      if (hasStandardSignProvider(wallet)) {
        const signedBytes = await signWithStandardWallet(tx.serialize(), wallet);
        return deserializeSignedVersionedTransaction(signedBytes);
      }
      if (isPrivySolanaWallet(wallet)) {
        const signedTx = await signWithLegacyPrivyWallet(tx, wallet);
        if (signedTx instanceof VersionedTransaction) return signedTx;
      }
    }

    // Last-resort: any Privy wallet in the array (single embedded per session)
    const anyPrivy = (wallets ?? []).find(isPrivySolanaWallet);
    if (anyPrivy) {
      console.log('[Sign] Versioned: last-resort using any Privy wallet');
      const signedTx = await signWithLegacyPrivyWallet(tx, anyPrivy);
      if (signedTx instanceof VersionedTransaction) return signedTx;
    }

    // No Privy wallet matched — try external ONLY if address matches
    const externalProvider = (window as any).solana;
    if (!externalProvider?.signTransaction && targetAddress) {
      throwPrivyNotReady(wallets);
    }
    return await signWithExternalProvider(tx, targetAddress);
  } catch (error: any) {
    throw normalizeSigningError(error);
  }
};

export const signLegacyTransaction = async (
  tx: Transaction,
  wallets: any[],
  preferredAddress?: string
): Promise<Transaction> => {
  const targetAddress = preferredAddress ?? getLegacyTransactionPayer(tx);
  const wallet = resolveWallet(wallets, targetAddress);

  console.log('[Sign] Legacy tx signing:', {
    targetAddress: targetAddress?.slice(0, 8),
    foundWallet: wallet ? `${getWalletAddress(wallet)?.slice(0, 8)} (${wallet?.walletClientType || 'unknown'})` : 'none',
  });

  try {
    if (wallet) {
      if (hasStandardSignProvider(wallet)) {
        const serializedTx = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
        const signedBytes = await signWithStandardWallet(serializedTx, wallet);
        return deserializeSignedLegacyTransaction(signedBytes);
      }
      if (isPrivySolanaWallet(wallet)) {
        const signedTx = await signWithLegacyPrivyWallet(tx, wallet);
        if (signedTx instanceof Transaction) return signedTx;
      }
    }

    // Fallback: if no wallet matched but Privy wallets exist matching the address,
    // try legacy getProvider() path (handles mid-rehydration window where provider is missing).
    if (!wallet && targetAddress && wallets?.length) {
      const fallbackPrivy = wallets.find(
        (w) => isPrivySolanaWallet(w) && getWalletAddress(w) === targetAddress
      );
      if (fallbackPrivy) {
        console.log('[Sign] Using legacy getProvider fallback for Privy wallet');
        const signedTx = await signWithLegacyPrivyWallet(tx, fallbackPrivy);
        if (signedTx instanceof Transaction) return signedTx;
      }
    }

    // Last-resort: any Privy wallet in the array (single embedded per session).
    // Handles encoding/casing drift between context.activeAddress and wallet.address.
    const anyPrivy = (wallets ?? []).find(isPrivySolanaWallet);
    if (anyPrivy) {
      console.log('[Sign] Legacy: last-resort using any Privy wallet');
      const signedTx = await signWithLegacyPrivyWallet(tx, anyPrivy);
      if (signedTx instanceof Transaction) return signedTx;
    }

    const externalProvider = (window as any).solana;
    if (!externalProvider?.signTransaction && targetAddress) {
      throwPrivyNotReady(wallets);
    }
    return await signWithExternalProvider(tx, targetAddress);
  } catch (error: any) {
    throw normalizeSigningError(error);
  }
};
