import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { usePrivy } from '@privy-io/react-auth';
import { useWallets as useSolanaWallets } from '@privy-io/react-auth/solana';

interface PrivyWalletContextType {
  isAuthenticated: boolean;
  isReady: boolean;
  address: string | null;
  chainId: number | null;
  login: () => void;
  logout: () => Promise<void>;
  connectWallet: () => void;
  user: any;
  externalAddress: string | null;
  externalChainId: number | null;
  isExternalConnected: boolean;
  disconnectExternalWallet: () => void;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets: solanaWallets } = useSolanaWallets();
  const [retryCount, setRetryCount] = useState(0);

  // Primary: get Solana address from the Solana wallets hook
  const solanaAddress = useMemo(() => {
    // First try the Solana wallets hook (most reliable)
    const embeddedSolana = solanaWallets.find(w => w.walletClientType === 'privy');
    if (embeddedSolana?.address) {
      return embeddedSolana.address;
    }
    // Fallback: check linkedAccounts
    const linked = user?.linkedAccounts?.find(
      (a: any) => a.type === 'solana_wallet' && a.walletClientType === 'privy'
    );
    return linked?.address ?? null;
  }, [solanaWallets, user?.linkedAccounts, retryCount]);

  // External Solana wallet (Phantom etc.)
  const externalSolanaAddress = useMemo(() => {
    const ext = solanaWallets.find(w => w.walletClientType !== 'privy');
    if (ext?.address) return ext.address;
    // Fallback: linkedAccounts
    const linked = user?.linkedAccounts?.find(
      (a: any) => a.type === 'solana_wallet' && a.walletClientType !== 'privy'
    );
    return linked?.address ?? null;
  }, [solanaWallets, user?.linkedAccounts, retryCount]);

  const isExternalConnected = !!externalSolanaAddress;

  // Retry if authenticated but no Solana address found yet
  useEffect(() => {
    if (authenticated && !solanaAddress && retryCount < 5) {
      const timer = setTimeout(() => {
        console.log(`🔄 [PrivyWallet] Retry #${retryCount + 1} looking for Solana wallet... wallets:`, 
          solanaWallets.map(w => ({ type: w.walletClientType, addr: w.address?.slice(0, 8) }))
        );
        setRetryCount(prev => prev + 1);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [authenticated, solanaAddress, retryCount, solanaWallets]);

  // Reset retry on user change
  useEffect(() => {
    setRetryCount(0);
  }, [user?.id]);

  useEffect(() => {
    if (solanaAddress) {
      console.log(`🐳 [PrivyWallet] Solana embedded wallet: ${solanaAddress}`);
    }
    if (externalSolanaAddress) {
      console.log(`🔗 [PrivyWallet] External Solana wallet: ${externalSolanaAddress}`);
    }
    if (authenticated && !solanaAddress) {
      console.log('⚠️ [PrivyWallet] Authenticated but no Solana wallet yet. SolanaWallets:', 
        solanaWallets.length, 'LinkedAccounts:', 
        user?.linkedAccounts?.map((a: any) => ({ type: a.type, client: a.walletClientType }))
      );
    }
  }, [solanaAddress, externalSolanaAddress, authenticated, solanaWallets, user?.linkedAccounts]);

  const disconnectExternalWallet = () => {
    const ext = solanaWallets.find(w => w.walletClientType !== 'privy');
    if (ext) {
      ext.disconnect();
    }
  };

  const value: PrivyWalletContextType = {
    isAuthenticated: authenticated,
    isReady: ready,
    address: solanaAddress,
    chainId: null,
    login,
    logout,
    connectWallet,
    user,
    externalAddress: externalSolanaAddress,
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
