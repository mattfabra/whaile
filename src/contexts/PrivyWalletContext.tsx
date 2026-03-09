import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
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

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets } = useWallets();

  // Extract Solana embedded wallet address from user.linkedAccounts
  // Extract Solana embedded wallet address from user.linkedAccounts
  const solanaAddress = useMemo(() => {
    if (!user?.linkedAccounts) return null;
    const solanaAccount = (user.linkedAccounts as any[]).find(
      (account) => account.type === 'solana_wallet' && account.walletClientType === 'privy'
    );
    return solanaAccount?.address ?? null;
  }, [user]);

  // Find first external Solana wallet (e.g. Phantom connected via Privy)
  const externalSolanaWallet = useMemo(() => {
    if (!user?.linkedAccounts) return null;
    return (user.linkedAccounts as any[]).find(
      (account) => account.type === 'solana_wallet' && account.walletClientType !== 'privy'
    ) ?? null;
  }, [user]);

  // Also check wallets array for external non-embedded wallets
  const externalWalletFromArray = useMemo(() => {
    return wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded') ?? null;
  }, [wallets]);

  const externalAddress = externalSolanaWallet?.address ?? externalWalletFromArray?.address ?? null;
  const isExternalConnected = !!externalAddress;

  const address = solanaAddress;

  useEffect(() => {
    if (solanaAddress) {
      console.log(`🐳 [PrivyWallet] Solana embedded wallet: ${solanaAddress}`);
    }
    if (externalAddress) {
      console.log(`🔗 [PrivyWallet] External wallet: ${externalAddress}`);
    }
  }, [solanaAddress, externalAddress]);

  const disconnectExternalWallet = () => {
    const extWallet = wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
    if (extWallet) {
      extWallet.disconnect();
    }
  };

  const value: PrivyWalletContextType = {
    isAuthenticated: authenticated,
    isReady: ready,
    address,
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
