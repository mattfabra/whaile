import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets } = useWallets();
  const [retryCount, setRetryCount] = useState(0);

  // Extract Solana embedded wallet address from linkedAccounts
  const solanaAddress = useMemo(() => {
    const accounts = (user?.linkedAccounts as any[]) ?? [];
    // Primary: embedded Solana wallet
    const embedded = accounts.find(
      (a) => a.type === 'solana_wallet' && a.walletClientType === 'privy'
    );
    if (embedded?.address) return embedded.address;
    // Fallback: any Solana wallet
    const anySolana = accounts.find((a) => a.type === 'solana_wallet');
    return anySolana?.address ?? null;
  }, [user?.linkedAccounts, retryCount]);

  // Extract external Solana wallet (Phantom etc.)
  const externalSolanaAddress = useMemo(() => {
    const accounts = (user?.linkedAccounts as any[]) ?? [];
    const ext = accounts.find(
      (a) => a.type === 'solana_wallet' && a.walletClientType !== 'privy'
    );
    if (ext?.address) return ext.address;
    // Fallback: check wallets array for non-embedded
    const extW = wallets.find((w: any) => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
    return extW?.address ?? null;
  }, [user?.linkedAccounts, wallets, retryCount]);

  const isExternalConnected = !!externalSolanaAddress;

  // Retry if authenticated but no Solana address found yet (Privy may still be creating it)
  useEffect(() => {
    if (authenticated && !solanaAddress && retryCount < 5) {
      const timer = setTimeout(() => {
        console.log(`🔄 [PrivyWallet] Retry #${retryCount + 1} looking for Solana wallet...`,
          'LinkedAccounts:', (user?.linkedAccounts as any[])?.map((a: any) => ({ type: a.type, client: a.walletClientType }))
        );
        setRetryCount(prev => prev + 1);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [authenticated, solanaAddress, retryCount, user?.linkedAccounts]);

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
      console.log('⚠️ [PrivyWallet] Authenticated but no Solana wallet yet. LinkedAccounts:',
        (user?.linkedAccounts as any[])?.map((a: any) => ({ type: a.type, client: a.walletClientType }))
      );
    }
  }, [solanaAddress, externalSolanaAddress, authenticated, user?.linkedAccounts]);

  const disconnectExternalWallet = () => {
    const extWallet = wallets.find((w: any) => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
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
