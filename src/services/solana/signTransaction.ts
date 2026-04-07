/**
 * Shared Solana signing utilities.
 * Always prefer the wallet that matches the transaction payer/current user address.
 */
import { Transaction, VersionedTransaction } from '@solana/web3.js';

const SOLANA_MAINNET_CHAIN = 'solana:mainnet';

const isSolanaAddress = (address?: string | null): address is string => {
  return Boolean(address && !address.startsWith('0x'));
};

const toUint8Array = (value: Uint8Array | ArrayLike<number>) => {
  return value instanceof Uint8Array ? value : new Uint8Array(value);
};

const getWalletAddress = (wallet: any): string | null => {
  if (isSolanaAddress(wallet?.address)) {
    return wallet.address;
  }

  if (Array.isArray(wallet?.accounts)) {
    const account = wallet.accounts.find((candidate: any) => isSolanaAddress(candidate?.address));
    if (account?.address) {
      return account.address;
    }
  }

  return null;
};

const isPrivySolanaWallet = (wallet: any): boolean => {
  return Boolean(
    getWalletAddress(wallet) &&
    (
      wallet?.walletClientType === 'privy' ||
      wallet?.isPrivyWallet === true ||
      wallet?.name === 'Privy' ||
      wallet?.features?.['privy:']
    )
  );
};

const hasStandardSignProvider = (wallet: any): boolean => {
  return typeof wallet?.provider?.signTransaction === 'function';
};

const getVersionedTransactionPayer = (tx: VersionedTransaction): string | null => {
  const payer = (tx as any)?.message?.staticAccountKeys?.[0];
  return typeof payer?.toBase58 === 'function' ? payer.toBase58() : null;
};

const getLegacyTransactionPayer = (tx: Transaction): string | null => {
  return tx.feePayer?.toBase58() ?? null;
};

const resolveWallet = (wallets: any[], preferredAddress?: string | null): any | null => {
  const solanaWallets = (wallets ?? []).filter((wallet) => isSolanaAddress(getWalletAddress(wallet)));

  const matchingWallets = preferredAddress
    ? solanaWallets.filter((wallet) => getWalletAddress(wallet) === preferredAddress)
    : solanaWallets;

  const candidatePool = matchingWallets.length > 0
    ? matchingWallets
    : preferredAddress
      ? []
      : solanaWallets;

  return (
    candidatePool.find((wallet) => isPrivySolanaWallet(wallet) && hasStandardSignProvider(wallet)) ??
    candidatePool.find(isPrivySolanaWallet) ??
    candidatePool.find(hasStandardSignProvider) ??
    null
  );
};

const normalizeSigningError = (error: any): Error => {
  const message = error?.message || String(error);

  if (message.includes('not been authorized by the user')) {
    return new Error('A carteira selecionada não autorizou esse endereço para assinatura');
  }

  return error instanceof Error ? error : new Error(message);
};

const deserializeSignedVersionedTransaction = (signedTransaction: Uint8Array | ArrayLike<number>) => {
  return VersionedTransaction.deserialize(toUint8Array(signedTransaction));
};

const deserializeSignedLegacyTransaction = (signedTransaction: Uint8Array | ArrayLike<number>) => {
  return Transaction.from(toUint8Array(signedTransaction));
};

const signWithStandardWallet = async (
  serializedTransaction: Uint8Array,
  wallet: any
): Promise<Uint8Array> => {
  const address = getWalletAddress(wallet);

  if (!address) {
    throw new Error('Carteira Solana sem endereço autorizado');
  }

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

const signWithLegacyPrivyWallet = async (tx: Transaction | VersionedTransaction, wallet: any) => {
  try {
    if (typeof wallet?.connect === 'function') {
      await wallet.connect();
    }
  } catch (connectErr) {
    console.warn('[Sign] Legacy Privy connect falhou (pode já estar conectada):', connectErr);
  }

  const provider = await wallet?.getProvider?.();
  if (provider?.signTransaction) {
    return await provider.signTransaction(tx);
  }

  if (typeof wallet?.signTransaction === 'function') {
    return await wallet.signTransaction(tx);
  }

  throw new Error('Carteira Privy sem método de assinatura disponível');
};

const signWithExternalProvider = async <T extends Transaction | VersionedTransaction>(
  tx: T,
  preferredAddress?: string | null
): Promise<T> => {
  const externalProvider = (window as any).solana;
  const externalAddress = externalProvider?.publicKey?.toBase58?.() ?? externalProvider?.selectedAddress ?? null;

  if (!externalProvider?.signTransaction) {
    throw new Error('Nenhuma carteira Solana disponível para assinatura');
  }

  if (preferredAddress && externalAddress && externalAddress !== preferredAddress) {
    throw new Error(`A carteira externa autorizada (${externalAddress}) não corresponde ao endereço da transação (${preferredAddress})`);
  }

  console.log('[Sign] Signing via external wallet (window.solana):', externalAddress ?? 'unknown');
  return await externalProvider.signTransaction(tx);
};

export const signVersionedTransaction = async (
  tx: VersionedTransaction,
  wallets: any[],
  preferredAddress?: string
): Promise<VersionedTransaction> => {
  const targetAddress = preferredAddress ?? getVersionedTransactionPayer(tx);
  const wallet = resolveWallet(wallets, targetAddress);

  try {
    if (wallet) {
      const walletAddress = getWalletAddress(wallet);
      console.log('[Sign] Signing versioned tx with wallet:', {
        targetAddress,
        walletAddress,
        walletClientType: wallet?.walletClientType,
        walletName: wallet?.name,
      });

      if (hasStandardSignProvider(wallet)) {
        const signedBytes = await signWithStandardWallet(tx.serialize(), wallet);
        return deserializeSignedVersionedTransaction(signedBytes);
      }

      if (isPrivySolanaWallet(wallet)) {
        const signedTx = await signWithLegacyPrivyWallet(tx, wallet);
        if (signedTx instanceof VersionedTransaction) {
          return signedTx;
        }
      }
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

  try {
    if (wallet) {
      const walletAddress = getWalletAddress(wallet);
      console.log('[Sign] Signing legacy tx with wallet:', {
        targetAddress,
        walletAddress,
        walletClientType: wallet?.walletClientType,
        walletName: wallet?.name,
      });

      if (hasStandardSignProvider(wallet)) {
        const serializedTx = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
        const signedBytes = await signWithStandardWallet(serializedTx, wallet);
        return deserializeSignedLegacyTransaction(signedBytes);
      }

      if (isPrivySolanaWallet(wallet)) {
        const signedTx = await signWithLegacyPrivyWallet(tx, wallet);
        if (signedTx instanceof Transaction) {
          return signedTx;
        }
      }
    }

    return await signWithExternalProvider(tx, targetAddress);
  } catch (error: any) {
    throw normalizeSigningError(error);
  }
};
