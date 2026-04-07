import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { usePrivy, useWallets, useConnectWallet } from '@privy-io/react-auth';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { signLegacyTransaction } from '@/services/solana/signTransaction';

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
  return Boolean(address && !address.startsWith('0x'));
};

const getSolanaWalletAddress = (wallet: any): string | null => {
  return isSolanaAddress(wallet?.address) ? wallet.address : null;
};

const isPrivySolanaWallet = (wallet: any): boolean => {
  return Boolean(getSolanaWalletAddress(wallet) && wallet?.walletClientType === 'privy');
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
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!authenticated || !ready) {
      console.log('[UnifiedWallet] Not authenticated or not ready, clearing address');
      setResolvedAddress(null);
      retryCountRef.current = 0;
      return;
    }

    const tryResolve = () => {
      console.log('[UnifiedWallet] Attempting to resolve Solana address...');
      console.log('[UnifiedWallet] user:', user ? 'present' : 'null');
      console.log('[UnifiedWallet] linkedAccounts:', user?.linkedAccounts?.length ?? 0);
      console.log('[UnifiedWallet] wallets:', wallets?.length ?? 0);

      // Priority 1: Prefer the embedded Privy Solana wallet (Whaile Wallet)
      if (wallets && wallets.length > 0) {
        const privyWallet = wallets.find((wallet: any) => isPrivySolanaWallet(wallet));
        if (privyWallet) {
          console.log('[UnifiedWallet] ✅ Resolved Privy Solana wallet:', privyWallet.address);
          setResolvedAddress(privyWallet.address);
          retryCountRef.current = 0;
          return;
        }
      }

      // Priority 2: Check user.linkedAccounts for a Solana account
      if (user?.linkedAccounts) {
        const solanaAccount = user.linkedAccounts.find(
          (account: any) => isSolanaAddress(account?.address) && (account.type === 'solana_wallet' || account.chainType === 'solana')
        ) as any;
        console.log('[UnifiedWallet] Found linked Solana account:', solanaAccount?.address ?? 'none');
        if (isSolanaAddress(solanaAccount?.address)) {
          console.log('[UnifiedWallet] ✅ Resolved Solana address from linkedAccounts:', solanaAccount.address);
          setResolvedAddress(solanaAccount.address);
          retryCountRef.current = 0;
          return;
        }
      }

      // Priority 3: fallback to any connected Solana wallet
      if (wallets && wallets.length > 0) {
        for (const wallet of wallets) {
          const walletAddress = getSolanaWalletAddress(wallet);
          console.log('[UnifiedWallet] Wallet:', walletAddress, 'type:', (wallet as any).walletClientType, 'chain:', (wallet as any).chainType);
          if (walletAddress) {
            console.log('[UnifiedWallet] ✅ Resolved fallback Solana wallet:', walletAddress);
            setResolvedAddress(walletAddress);
            retryCountRef.current = 0;
            return;
          }
        }
      }

      // Retry up to 3 times every 2 seconds
      if (retryCountRef.current < 3) {
        retryCountRef.current++;
        console.log(`[UnifiedWallet] ⏳ Retry ${retryCountRef.current}/3 in 2s...`);
        retryTimerRef.current = setTimeout(tryResolve, 2000);
      } else {
        console.warn('[UnifiedWallet] ❌ Failed to resolve Solana address after 3 retries');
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
        
        // Read actual decimals from known tokens, fallback to 9
        const knownToken = SOLANA_KNOWN_TOKENS.find(t => t.address === mint);
        const decimals = knownToken?.decimals ?? 9;
        const amount = rawAmount / Math.pow(10, decimals);
        if (amount > 0) tokenList.push({ mint, amount, decimals, symbol: knownToken?.symbol });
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

  const signTransaction = useCallback(async (tx: Transaction): Promise<Transaction> => {
    return await signLegacyTransaction(tx, wallets as any[], resolvedAddress ?? undefined);
  }, [wallets, resolvedAddress]);

  const login = useCallback(() => { privyLogin(); }, [privyLogin]);
  const connectExternalWallet = useCallback(() => {
    privyConnectWallet({ walletChainType: 'solana-only' });
  }, [privyConnectWallet]);
  const logout = useCallback(async () => {
    await privyLogout();
    setIsLocked(false); setResolvedAddress(null); setSolBalance(0); setTokens([]);
  }, [privyLogout]);
  const lock = useCallback(() => setIsLocked(true), []);
  const unlock = useCallback(() => setIsLocked(false), []);

  const value: UnifiedWalletContextType = {
    isAuthenticated: authenticated,
    walletAddress: resolvedAddress,
    solBalance, tokens, isLocked, login, connectExternalWallet, logout, lock, unlock,
    isLoadingBalance, refreshBalance: fetchBalances,
    walletType: authenticated ? 'whaile' : null,
    address: resolvedAddress, signer: null, signTransaction,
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

// Fallback provider for when Privy is not available
const fallbackValue: UnifiedWalletContextType = {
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
