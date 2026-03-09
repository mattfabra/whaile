import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';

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

// Helper to extract Solana address from linkedAccounts
const findSolanaAddress = (linkedAccounts: any[], walletClientType?: string): string | null => {
  const filter = walletClientType
    ? (a: any) => a.type === 'solana_wallet' && a.walletClientType === walletClientType
    : (a: any) => a.type === 'solana_wallet';
  return linkedAccounts.find(filter)?.address ?? null;
};

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets } = useWallets();
  const [retryCount, setRetryCount] = useState(0);

  const accounts = (user?.linkedAccounts as any[]) ?? [];

  // Extract embedded Solana wallet address
  const solanaAddress = useMemo(() => findSolanaAddress(accounts, 'privy'), [accounts, retryCount]);

  // Extract external Solana wallet (Phantom etc.)
  const externalSolanaAddress = useMemo(() => {
    const ext = accounts.find(
      (a) => a.type === 'solana_wallet' && a.walletClientType !== 'privy'
    );
    if (ext) return ext.address;
    // Fallback: check wallets array
    const extW = wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
    return extW?.address ?? null;
  }, [accounts, wallets, retryCount]);

  const isExternalConnected = !!externalSolanaAddress;

  // Retry: if authenticated but no Solana address found, retry after 2s (Privy may still be creating it)
  useEffect(() => {
    if (authenticated && !solanaAddress && retryCount < 3) {
      const timer = setTimeout(() => {
        console.log(`🔄 [PrivyWallet] Retry #${retryCount + 1} looking for Solana wallet...`);
        setRetryCount(prev => prev + 1);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [authenticated, solanaAddress, retryCount]);

  // Reset retry count on user change
  useEffect(() => {
    setRetryCount(0);
  }, [user?.id]);

  useEffect(() => {
    if (solanaAddress) {
      console.log(`🐳 [PrivyWallet] Solana embedded wallet: ${solanaAddress}`);
    }
    if (externalSolanaAddress) {
      console.log(`🔗 [PrivyWallet] External wallet: ${externalSolanaAddress}`);
    }
    if (authenticated && !solanaAddress) {
      console.log('⚠️ [PrivyWallet] Authenticated but no Solana wallet found yet. LinkedAccounts:', 
        accounts.map(a => ({ type: a.type, client: a.walletClientType }))
      );
    }
  }, [solanaAddress, externalSolanaAddress, authenticated, accounts]);

  const disconnectExternalWallet = () => {
    const extWallet = wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
    if (extWallet) {
      extWallet.disconnect();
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
