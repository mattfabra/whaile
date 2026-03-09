import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useWallets } from '@privy-io/react-auth/solana';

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

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets: solanaWallets } = useWallets();
  const [solanaAddress, setSolanaAddress] = useState<string | null>(null);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Extract embedded Solana address from user.linkedAccounts (reliable source)
  const embeddedAddressFromLinked = (() => {
    if (!user?.linkedAccounts) return null;
    const solanaAccount = (user.linkedAccounts as any[]).find(
      (account) => account.type === 'solana_wallet' && account.walletClientType === 'privy'
    );
    return solanaAccount?.address ?? null;
  })();

  // Find the matching wallet object from solanaWallets for signing
  const embeddedWallet = embeddedAddressFromLinked
    ? solanaWallets.find((w) => w.address === embeddedAddressFromLinked)
    : solanaWallets[0]; // fallback to first wallet

  // Find external Solana wallet (any wallet that isn't the embedded one)
  const externalWallet = solanaWallets.find(
    (w) => w.address !== embeddedAddressFromLinked
  );

  // Retry logic for embedded Solana wallet address
  useEffect(() => {
    // Clear previous timer
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    if (!authenticated) {
      setSolanaAddress(null);
      retryCountRef.current = 0;
      return;
    }

    if (embeddedWallet?.address) {
      setSolanaAddress(embeddedWallet.address);
      retryCountRef.current = 0;
      console.log(`🐳 [PrivyWallet] Solana embedded wallet: ${embeddedWallet.address}`);
      return;
    }

    // Wallet not yet available — retry
    if (retryCountRef.current < MAX_RETRIES) {
      retryCountRef.current += 1;
      console.log(`⏳ [PrivyWallet] Solana wallet not found, retry ${retryCountRef.current}/${MAX_RETRIES}...`);
      retryTimerRef.current = setTimeout(() => {
        // Force re-evaluation via state change
        setSolanaAddress((prev) => prev);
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
  }, [authenticated, embeddedWallet?.address, solanaWallets.length]);

  const externalAddress = externalWallet?.address ?? null;
  const isExternalConnected = !!externalAddress;

  useEffect(() => {
    if (externalAddress) {
      console.log(`🔗 [PrivyWallet] External Solana wallet: ${externalAddress}`);
    }
  }, [externalAddress]);

  const disconnectExternalWallet = useCallback(() => {
    if (externalWallet) {
      externalWallet.disconnect();
    }
  }, [externalWallet]);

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
