import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

type WalletType = 'whaile' | 'external' | null;

interface TokenInfo {
  mint: string;
  amount: number;
  decimals: number;
  symbol?: string;
}

interface UnifiedWalletContextType {
  isAuthenticated: boolean;
  walletAddress: string | null;
  solBalance: number;
  tokens: TokenInfo[];
  isLocked: boolean;
  login: () => void;
  logout: () => Promise<void>;
  lock: () => void;
  unlock: () => void;
  isLoadingBalance: boolean;
  refreshBalance: () => void;
  walletType: WalletType;
  address: string | null;
  signer: any | null;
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

// Safely import Privy hooks - they may not be available if PrivyProvider failed
function usePrivySafe() {
  try {
    const { usePrivy } = require('@privy-io/react-auth');
    return usePrivy();
  } catch {
    return { authenticated: false, login: () => {}, logout: async () => {}, user: null, ready: true };
  }
}

function useWalletsSafe() {
  try {
    const { useWallets } = require('@privy-io/react-auth');
    return useWallets();
  } catch {
    return { wallets: [] };
  }
}

export const UnifiedWalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  let privyData = { authenticated: false, login: () => {}, logout: async () => {}, user: null as any, ready: true };
  let walletsData = { wallets: [] as any[] };

  try {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { usePrivy, useWallets } = require('@privy-io/react-auth');
    // eslint-disable-next-line react-hooks/rules-of-hooks
    privyData = usePrivy();
    // eslint-disable-next-line react-hooks/rules-of-hooks
    walletsData = useWallets();
  } catch (e) {
    console.warn('[UnifiedWallet] Privy hooks not available, running in fallback mode');
  }

  const { authenticated, login: privyLogin, logout: privyLogout, user, ready } = privyData;
  const { wallets } = walletsData;

  const [isLocked, setIsLocked] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!authenticated || !ready) {
      setResolvedAddress(null);
      retryCountRef.current = 0;
      return;
    }

    const tryResolve = () => {
      if (wallets && wallets.length > 0 && wallets[0]?.address) {
        const addr = wallets[0].address;
        if (!addr.startsWith('0x')) {
          setResolvedAddress(addr);
          retryCountRef.current = 0;
          return;
        }
      }

      if (user?.linkedAccounts) {
        const solanaAccount = user.linkedAccounts.find(
          (a: any) => a.type === 'solana_wallet'
        ) as any;
        if (solanaAccount?.address && !solanaAccount.address.startsWith('0x')) {
          setResolvedAddress(solanaAccount.address);
          retryCountRef.current = 0;
          return;
        }
      }

      if (retryCountRef.current < 5) {
        retryCountRef.current++;
        console.log(`[Wallet] Retry ${retryCountRef.current}/5 to resolve Solana address...`);
        retryTimerRef.current = setTimeout(tryResolve, 2000);
      }
    };

    tryResolve();
    return () => { if (retryTimerRef.current) clearTimeout(retryTimerRef.current); };
  }, [authenticated, ready, wallets, user]);

  const fetchBalances = useCallback(async () => {
    if (!resolvedAddress) { setSolBalance(0); setTokens([]); return; }
    setIsLoadingBalance(true);
    try {
      const connection = new Connection(RPC_URL, 'confirmed');
      const pubkey = new PublicKey(resolvedAddress);
      const lamports = await connection.getBalance(pubkey);
      setSolBalance(lamports / LAMPORTS_PER_SOL);

      const TOKEN_PROGRAM_ID = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
      const tokenAccounts = await connection.getTokenAccountsByOwner(pubkey, { programId: TOKEN_PROGRAM_ID });
      const tokenList: TokenInfo[] = [];
      for (const { account } of tokenAccounts.value) {
        const data = account.data;
        const mint = new PublicKey(data.slice(0, 32)).toBase58();
        const amountBuf = data.slice(64, 72);
        const rawAmount = Number(amountBuf.readBigUInt64LE(0));
        const amount = rawAmount / 1e9;
        if (amount > 0) tokenList.push({ mint, amount, decimals: 9 });
      }
      setTokens(tokenList);
    } catch (err) {
      console.error('[Wallet] Error fetching balances:', err);
    } finally {
      setIsLoadingBalance(false);
    }
  }, [resolvedAddress]);

  useEffect(() => {
    fetchBalances();
    const interval = setInterval(fetchBalances, 30000);
    return () => clearInterval(interval);
  }, [fetchBalances]);

  const login = useCallback(() => { privyLogin(); }, [privyLogin]);
  const logout = useCallback(async () => {
    await privyLogout();
    setIsLocked(false); setResolvedAddress(null); setSolBalance(0); setTokens([]);
  }, [privyLogout]);
  const lock = useCallback(() => setIsLocked(true), []);
  const unlock = useCallback(() => setIsLocked(false), []);

  const value: UnifiedWalletContextType = {
    isAuthenticated: authenticated,
    walletAddress: resolvedAddress,
    solBalance, tokens, isLocked, login, logout, lock, unlock,
    isLoadingBalance, refreshBalance: fetchBalances,
    walletType: authenticated ? 'whaile' : null,
    address: resolvedAddress, signer: null,
    isConnected: authenticated && !!resolvedAddress,
    isLoading: !ready, chainId: null,
    switchWalletType: async () => {},
    disconnectWallet: () => { logout(); },
    lockAllWallets: lock, unlockWallet: unlock,
    isWalletLocked: isLocked,
    externalAccount: null, isExternalConnected: false,
    privyAddress: resolvedAddress, isPrivyConnected: authenticated,
  };

  return (
    <UnifiedWalletContext.Provider value={value}>
      {children}
    </UnifiedWalletContext.Provider>
  );
};

export const useUnifiedWallet = () => {
  const context = useContext(UnifiedWalletContext);
  if (!context) throw new Error('useUnifiedWallet must be used within UnifiedWalletProvider');
  return context;
};
