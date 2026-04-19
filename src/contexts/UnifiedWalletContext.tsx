import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { usePrivy, useWallets, useConnectWallet } from '@privy-io/react-auth';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { signLegacyTransaction } from '@/services/solana/signTransaction';
import { resolveToken, loadJupiterTokenList } from '@/services/solana/jupiterTokenCache';

type WalletType = 'whaile' | 'external' | null;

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
    if (!authenticated || !ready) {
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
    if (!activeAddress) { setSolBalance(0); setTokens([]); return; }
    setIsLoadingBalance(true);
    try {
      const connection = new Connection(RPC_URL, 'confirmed');
      const pubkey = new PublicKey(activeAddress);
      const lamports = await connection.getBalance(pubkey);
      setSolBalance(lamports / LAMPORTS_PER_SOL);

      const accountGroups = await Promise.all([
        connection.getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_PROGRAM_ID }),
        connection.getParsedTokenAccountsByOwner(pubkey, { programId: TOKEN_2022_PROGRAM_ID }),
      ]);

      const tokenMap = new Map<string, TokenInfo>();
      for (const group of accountGroups) {
        for (const { account } of group.value) {
          const parsedInfo = (account.data as any)?.parsed?.info;
          const mint = parsedInfo?.mint as string | undefined;
          if (!mint) continue;

          const tokenAmount = parsedInfo?.tokenAmount;
          const decimals = (tokenAmount?.decimals as number | undefined) ?? 9;

          // Robust amount extraction: prefer uiAmountString, fallback to amount/10^decimals
          let amount = 0;
          if (tokenAmount?.uiAmountString) {
            amount = parseFloat(tokenAmount.uiAmountString);
          } else if (tokenAmount?.amount != null) {
            amount = Number(tokenAmount.amount) / Math.pow(10, decimals);
          } else if (typeof tokenAmount?.uiAmount === 'number') {
            amount = tokenAmount.uiAmount;
          }

          if (!isFinite(amount) || amount <= 0) continue;

          const cached = resolveToken(mint);
          const knownToken = SOLANA_KNOWN_TOKENS.find(t => t.address === mint);
          const nextDecimals = knownToken?.decimals ?? cached.decimals ?? decimals;
          const symbol = knownToken?.symbol ?? (cached.symbol.includes('...') ? undefined : cached.symbol);
          const existing = tokenMap.get(mint);

          tokenMap.set(mint, {
            mint,
            amount: (existing?.amount ?? 0) + amount,
            decimals: nextDecimals,
            symbol,
          });
        }
      }

      setTokens(Array.from(tokenMap.values()));
    } catch (err) {
      console.error('[Wallet] Error fetching balances:', err);
    } finally {
      setIsLoadingBalance(false);
      setRefreshKey(prev => prev + 1);
    }
  }, [activeAddress]);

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
