import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { usePrivy, useWallets, useConnectWallet } from '@privy-io/react-auth';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { signLegacyTransaction } from '@/services/solana/signTransaction';
import { resolveToken, loadJupiterTokenList } from '@/services/solana/jupiterTokenCache';

type WalletType = 'whaile' | 'external' | null;

const FALLBACK_RPC_URL = 'https://api.mainnet-beta.solana.com';
const TOKEN_PROGRAM_IDS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID] as const;

interface TokenInfo {
  mint: string;
  amount: number;
  decimals: number;
  symbol?: string;
}

interface UnifiedWalletContextType {
  refreshKey: number;
  isAuthenticated: boolean;
  walletAddress: string | null;
  solBalance: number;
  tokens: TokenInfo[];
  isLocked: boolean;
  login: () => void;
  connectExternalWallet: () => void;
  logout: () => Promise<void>;
  lock: () => void;
  unlock: () => void;
  isLoadingBalance: boolean;
  refreshBalance: () => void;
  walletType: WalletType;
  address: string | null;
  signer: any | null;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
  isConnected: boolean;
  isLoading: boolean;
  chainId: number | null;
  switchWalletType: (type: WalletType) => Promise<void>;
  disconnectWallet: () => void;
  lockAllWallets: () => void;
  unlockWallet: () => void;
  isWalletLocked: boolean;
  externalAccount: string | null;
  isExternalConnected: boolean;
  privyAddress: string | null;
  isPrivyConnected: boolean;
}

const UnifiedWalletContext = createContext<UnifiedWalletContextType | undefined>(undefined);

const RPC_URL = import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com';
const BALANCE_RPC_URLS = Array.from(new Set([RPC_URL, FALLBACK_RPC_URL].filter(Boolean)));

const parseRawTokenAmount = (rawAmount: string, decimals: number): number => {
  const normalized = rawAmount.replace(/^0+/, '') || '0';
  if (normalized === '0') return 0;
  if (decimals <= 0) return Number(normalized);

  const padded = normalized.padStart(decimals + 1, '0');
  const whole = padded.slice(0, -decimals) || '0';
  const fraction = padded.slice(-decimals).replace(/0+$/, '');
  return Number(fraction ? `${whole}.${fraction}` : whole);
};

const resolveTrustedDecimals = async (connection: Connection, mint: string, fallbackDecimals?: number): Promise<number> => {
  const knownToken = SOLANA_KNOWN_TOKENS.find(token => token.address === mint);
  if (knownToken) return knownToken.decimals;

  const cachedToken = resolveToken(mint);
  if (cachedToken.name !== 'Unknown Token' && Number.isFinite(cachedToken.decimals)) {
    return cachedToken.decimals;
  }

  try {
    const mintInfo = await connection.getParsedAccountInfo(new PublicKey(mint));
    const parsedDecimals = Number((mintInfo.value?.data as any)?.parsed?.info?.decimals);
    if (Number.isFinite(parsedDecimals)) return parsedDecimals;
  } catch (error) {
    console.warn('[UnifiedWallet] Failed to resolve mint decimals:', mint, error);
  }

  return Number.isFinite(fallbackDecimals) ? fallbackDecimals! : 9;
};

const parseTokenBalance = (tokenAmount: any, trustedDecimals?: number): { amount: number; decimals: number } => {
  const rpcDecimals = Number(tokenAmount?.decimals ?? NaN);
  const decimals = Number.isFinite(trustedDecimals) ? trustedDecimals! : Number.isFinite(rpcDecimals) ? rpcDecimals : 9;

  const rawAmount = typeof tokenAmount?.amount === 'string'
    ? tokenAmount.amount
    : tokenAmount?.amount != null
      ? String(tokenAmount.amount)
      : '';

  if (rawAmount) {
    const amount = parseRawTokenAmount(rawAmount, decimals);
    if (Number.isFinite(amount)) return { amount, decimals };
  }

  if (typeof tokenAmount?.uiAmountString === 'string' && tokenAmount.uiAmountString.trim() !== '') {
    const amount = parseFloat(tokenAmount.uiAmountString);
    if (Number.isFinite(amount)) return { amount, decimals };
  }

  if (typeof tokenAmount?.uiAmount === 'number' && Number.isFinite(tokenAmount.uiAmount)) {
    return { amount: tokenAmount.uiAmount, decimals };
  }

  return { amount: 0, decimals };
};

const fetchBalancesFromRpc = async (rpcUrl: string, walletAddress: string) => {
  const connection = new Connection(rpcUrl, 'confirmed');
  const pubkey = new PublicKey(walletAddress);
  const [lamports, ...accountGroups] = await Promise.all([
    connection.getBalance(pubkey),
    ...TOKEN_PROGRAM_IDS.map((programId) =>
      connection.getParsedTokenAccountsByOwner(pubkey, { programId })
    ),
  ]);

  const tokenMap = new Map<string, TokenInfo>();
  const parsedAccounts = accountGroups.flatMap((group) =>
    group.value
      .map(({ account }) => (account.data as any)?.parsed?.info)
      .filter((info): info is { mint: string; tokenAmount: any } => Boolean(info?.mint))
  );

  const decimalsEntries = await Promise.all(
    Array.from(new Set(parsedAccounts.map((info) => info.mint))).map(async (mint) => {
      const fallbackDecimals = Number(parsedAccounts.find((info) => info.mint === mint)?.tokenAmount?.decimals ?? 9);
      return [mint, await resolveTrustedDecimals(connection, mint, fallbackDecimals)] as const;
    })
  );
  const mintDecimals = new Map<string, number>(decimalsEntries);

  for (const parsedInfo of parsedAccounts) {
      const mint = parsedInfo.mint;
      const trustedDecimals = mintDecimals.get(mint);
      const { amount, decimals } = parseTokenBalance(parsedInfo?.tokenAmount, trustedDecimals);
      console.log('[UnifiedWallet] 🪙 raw account', {
        rpc: rpcUrl,
        mint,
        rawTokenAmount: parsedInfo?.tokenAmount,
        parsedAmount: amount,
        parsedDecimals: decimals,
        trustedDecimals,
      });
      if (!Number.isFinite(amount) || amount <= 0) continue;

      const cached = resolveToken(mint);
      const knownToken = SOLANA_KNOWN_TOKENS.find(t => t.address === mint);
      const existing = tokenMap.get(mint);

      tokenMap.set(mint, {
        mint,
        amount: (existing?.amount ?? 0) + amount,
        decimals: knownToken?.decimals ?? cached.decimals ?? decimals,
        symbol: knownToken?.symbol ?? (cached.symbol.includes('...') ? existing?.symbol : cached.symbol),
      });
  }

  return {
    rpcUrl,
    solBalance: lamports / LAMPORTS_PER_SOL,
    tokenMap,
  };
};

const isSolanaAddress = (address?: string | null): address is string => {
  return Boolean(address && !address.startsWith('0x') && address.length >= 32);
};

const getSolanaWalletAddress = (wallet: any): string | null => {
  return isSolanaAddress(wallet?.address) ? wallet.address : null;
};

const isPrivySolanaWallet = (wallet: any): boolean => {
  return Boolean(getSolanaWalletAddress(wallet) && wallet?.walletClientType === 'privy');
};

const isExternalSolanaWallet = (wallet: any): boolean => {
  return Boolean(getSolanaWalletAddress(wallet) && wallet?.walletClientType !== 'privy');
};

// This is the real provider that uses Privy hooks — must be rendered inside PrivyProvider
export const UnifiedWalletProviderInner: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { authenticated, login: privyLogin, logout: privyLogout, user, ready } = usePrivy();
  const { wallets } = useWallets();
  const { connectWallet: privyConnectWallet } = useConnectWallet();

  const [isLocked, setIsLocked] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [privyAddress, setPrivyAddress] = useState<string | null>(null);
  const [externalAddress, setExternalAddress] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Resolve wallet addresses separately ───
  useEffect(() => {
    if (!ready && authenticated) return;

    if (!authenticated) {
      setPrivyAddress(null);
      setExternalAddress(null);
      retryCountRef.current = 0;
      return;
    }

    const tryResolve = () => {
      let foundPrivy: string | null = null;
      let foundExternal: string | null = null;

      // Check wallets array
      if (wallets && wallets.length > 0) {
        for (const wallet of wallets) {
          const addr = getSolanaWalletAddress(wallet);
          if (!addr) continue;
          if (isPrivySolanaWallet(wallet)) {
            foundPrivy = addr;
          } else if (isExternalSolanaWallet(wallet)) {
            foundExternal = addr;
          }
        }
      }

      // Fallback: check linkedAccounts for Privy address
      if (!foundPrivy && user?.linkedAccounts) {
        const solanaAccount = user.linkedAccounts.find(
          (account: any) => isSolanaAddress(account?.address) && (account.type === 'solana_wallet' || account.chainType === 'solana')
        ) as any;
        if (isSolanaAddress(solanaAccount?.address)) {
          foundPrivy = solanaAccount.address;
        }
      }

      if (foundPrivy || foundExternal) {
        setPrivyAddress(foundPrivy);
        setExternalAddress(foundExternal);
        retryCountRef.current = 0;
        console.log('[UnifiedWallet] ✅ Resolved:', {
          privy: foundPrivy?.slice(0, 8),
          external: foundExternal?.slice(0, 8),
        });
      } else if (retryCountRef.current < 5) {
        retryCountRef.current++;
        retryTimerRef.current = setTimeout(tryResolve, 2000);
      } else {
        console.warn('[UnifiedWallet] ❌ Failed to resolve any Solana address');
      }
    };

    tryResolve();
    return () => { if (retryTimerRef.current) clearTimeout(retryTimerRef.current); };
  }, [authenticated, ready, wallets, user]);

  // ─── Derive active address based on mutual exclusion policy ───
  // Privy (Whaile Wallet) takes priority. External only if no Privy.
  const activeAddress = privyAddress ?? externalAddress ?? null;
  const activeWalletType: WalletType = privyAddress ? 'whaile' : externalAddress ? 'external' : null;
  const isExternalConnected = Boolean(externalAddress && !privyAddress);

  // Load Jupiter token cache on mount
  useEffect(() => { loadJupiterTokenList(); }, []);

  const fetchBalances = useCallback(async () => {
    if (!activeAddress) {
      if (!authenticated) {
        setSolBalance(0);
        setTokens([]);
      }
      return;
    }
    console.log('[UnifiedWallet] 🔍 Fetching on-chain balances for active address:', activeAddress, '| type:', activeWalletType);
    setIsLoadingBalance(true);
    try {
      const results = await Promise.allSettled(
        BALANCE_RPC_URLS.map((rpcUrl) => fetchBalancesFromRpc(rpcUrl, activeAddress))
      );

      const successfulResults = results
        .filter((result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof fetchBalancesFromRpc>>> => result.status === 'fulfilled')
        .map(result => result.value);

      if (successfulResults.length === 0) {
        throw new Error('Nenhum RPC conseguiu carregar os saldos on-chain.');
      }

      const mergedTokens = new Map<string, TokenInfo>();
      let nextSolBalance = 0;

      for (const result of successfulResults) {
        nextSolBalance = Math.max(nextSolBalance, result.solBalance);

        result.tokenMap.forEach((token, mint) => {
          const existing = mergedTokens.get(mint);
          if (!existing || token.amount > existing.amount) {
            mergedTokens.set(mint, token);
          }
        });
      }

      setSolBalance(nextSolBalance);
      const finalTokens = Array.from(mergedTokens.values()).sort((a, b) => b.amount - a.amount);
      setTokens(finalTokens);
      console.log('[UnifiedWallet] ✅ Balances loaded:', {
        sol: nextSolBalance,
        tokenCount: finalTokens.length,
        mints: finalTokens.map(t => `${t.symbol ?? '?'}=${t.amount}`),
      });

      const rpcDisagreements = successfulResults.filter((result) => {
        const jitoAmount = result.tokenMap.get('J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn')?.amount ?? 0;
        const mergedJitoAmount = mergedTokens.get('J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn')?.amount ?? 0;
        return jitoAmount !== mergedJitoAmount;
      });

      if (rpcDisagreements.length > 0) {
        console.warn('[UnifiedWallet] RPC divergence detected for SPL balances:', rpcDisagreements.map((item) => item.rpcUrl));
      }
    } catch (err) {
      console.error('[Wallet] Error fetching balances:', err);
    } finally {
      setIsLoadingBalance(false);
      setRefreshKey(prev => prev + 1);
    }
  }, [activeAddress, authenticated]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  const signTransactionFn = useCallback(async (tx: Transaction): Promise<Transaction> => {
    return await signLegacyTransaction(tx, wallets as any[], activeAddress ?? undefined);
  }, [wallets, activeAddress]);

  const login = useCallback(() => { privyLogin(); }, [privyLogin]);
  const connectExternalWallet = useCallback(() => {
    privyConnectWallet({ walletChainType: 'solana-only' });
  }, [privyConnectWallet]);
  const logout = useCallback(async () => {
    await privyLogout();
    setIsLocked(false); setPrivyAddress(null); setExternalAddress(null); setSolBalance(0); setTokens([]);
  }, [privyLogout]);
  const lock = useCallback(() => setIsLocked(true), []);
  const unlock = useCallback(() => setIsLocked(false), []);

  const value: UnifiedWalletContextType = {
    isAuthenticated: authenticated,
    walletAddress: activeAddress,
    solBalance, tokens, isLocked, login, connectExternalWallet, logout, lock, unlock,
    isLoadingBalance, refreshBalance: fetchBalances, refreshKey,
    walletType: activeWalletType,
    address: activeAddress, signer: null, signTransaction: signTransactionFn,
    isConnected: authenticated && !!activeAddress,
    isLoading: !ready, chainId: null,
    switchWalletType: async () => {},
    disconnectWallet: () => { logout(); },
    lockAllWallets: lock, unlockWallet: unlock,
    isWalletLocked: isLocked,
    externalAccount: externalAddress,
    isExternalConnected,
    privyAddress,
    isPrivyConnected: authenticated && !!privyAddress,
  };

  return (
    <UnifiedWalletContext.Provider value={value}>
      {children}
    </UnifiedWalletContext.Provider>
  );
};

// Fallback provider for when Privy is not available
const fallbackValue: UnifiedWalletContextType = {
  refreshKey: 0,
  isAuthenticated: false, walletAddress: null, solBalance: 0, tokens: [],
  isLocked: false, login: () => {}, connectExternalWallet: () => {}, logout: async () => {}, lock: () => {}, unlock: () => {},
  isLoadingBalance: false, refreshBalance: () => {},
  walletType: null, address: null, signer: null, signTransaction: async () => { throw new Error('Wallet not connected'); }, isConnected: false,
  isLoading: false, chainId: null, switchWalletType: async () => {},
  disconnectWallet: () => {}, lockAllWallets: () => {}, unlockWallet: () => {},
  isWalletLocked: false, externalAccount: null, isExternalConnected: false,
  privyAddress: null, isPrivyConnected: false,
};

export const UnifiedWalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  return (
    <UnifiedWalletContext.Provider value={fallbackValue}>
      {children}
    </UnifiedWalletContext.Provider>
  );
};

export const useUnifiedWallet = () => {
  const context = useContext(UnifiedWalletContext);
  if (!context) throw new Error('useUnifiedWallet must be used within UnifiedWalletProvider');
  return context;
};
