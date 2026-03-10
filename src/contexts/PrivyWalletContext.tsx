import React, { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';

interface PrivyWalletContextType {
  isAuthenticated: boolean;
  isReady: boolean;
  address: string | null; // Solana address (base58)
  chainId: number | null;
  login: () => void;
  logout: () => Promise<void>;
  connectWallet: () => void;
  user: any;
  // External wallet info (non-embedded, e.g. Phantom)
  externalAddress: string | null;
  externalChainId: number | null;
  isExternalConnected: boolean;
  disconnectExternalWallet: () => void;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 1500;

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets } = useWallets();
  const [solanaAddress, setSolanaAddress] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Extract Solana embedded wallet address from user.linkedAccounts
  const embeddedSolanaAddress = useMemo(() => {
    if (!user?.linkedAccounts) return null;
    const solanaAccount = (user.linkedAccounts as any[]).find(
      (account: any) => account.type === 'solana_wallet' && account.walletClientType === 'privy'
    );
    return solanaAccount?.address ?? null;
  }, [user]);

  // Also try to find Solana wallet from wallets array (backup)
  const solanaWalletFromArray = useMemo(() => {
    return wallets.find(w => w.walletClientType === 'privy' && w.chainType === 'solana') ?? null;
  }, [wallets]);

  // Find external Solana wallet from user.linkedAccounts
  const externalSolanaAddress = useMemo(() => {
    if (!user?.linkedAccounts) return null;
    const ext = (user.linkedAccounts as any[]).find(
      (account: any) => account.type === 'solana_wallet' && account.walletClientType !== 'privy'
    );
    return ext?.address ?? null;
  }, [user]);

  // Also check wallets array for external non-embedded wallets
  const externalWalletFromArray = useMemo(() => {
    return wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded') ?? null;
  }, [wallets]);

  const externalAddress = externalSolanaAddress ?? externalWalletFromArray?.address ?? null;
  const isExternalConnected = !!externalAddress;

  // Resolve address from multiple sources
  const resolvedAddress = embeddedSolanaAddress ?? solanaWalletFromArray?.address ?? null;

  // Retry logic for Solana wallet address detection
  useEffect(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    if (!authenticated) {
      setSolanaAddress(null);
      setRetryCount(0);
      return;
    }

    if (resolvedAddress) {
      setSolanaAddress(resolvedAddress);
      setRetryCount(0);
      console.log(`🐳 [PrivyWallet] Solana wallet found: ${resolvedAddress}`);
      return;
    }

    // Wallet not yet available — retry using state to force re-render
    if (retryCount < MAX_RETRIES) {
      console.log(`⏳ [PrivyWallet] Solana wallet not found, retry ${retryCount + 1}/${MAX_RETRIES}...`);
      retryTimerRef.current = setTimeout(() => {
        setRetryCount(prev => prev + 1);
      }, RETRY_DELAY_MS);
    } else {
      console.warn('⚠️ [PrivyWallet] Solana wallet not found after retries');
      setSolanaAddress(null);
    }

    return () => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
      }
    };
  }, [authenticated, resolvedAddress, retryCount]);

  useEffect(() => {
    if (externalAddress) {
      console.log(`🔗 [PrivyWallet] External wallet: ${externalAddress}`);
    }
  }, [externalAddress]);

  const disconnectExternalWallet = useCallback(() => {
    const extWallet = wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
    if (extWallet) {
      extWallet.disconnect();
    }
  }, [wallets]);

  const value: PrivyWalletContextType = {
    isAuthenticated: authenticated,
    isReady: ready,
    address: solanaAddress,
    chainId: null, // Solana doesn't use EVM chainId
    login,
    logout,
    connectWallet,
    user,
    externalAddress,
    externalChainId: null,
    isExternalConnected,
    disconnectExternalWallet,
  };

  return (
    <PrivyWalletContext.Provider value={value}>
      {children}
    </PrivyWalletContext.Provider>
  );
};

export const usePrivyWallet = () => {
  const context = useContext(PrivyWalletContext);
  if (!context) {
    throw new Error('usePrivyWallet must be used within PrivyWalletProvider');
  }
  return context;
};
