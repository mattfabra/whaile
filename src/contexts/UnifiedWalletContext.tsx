import React, { createContext, useContext, ReactNode } from 'react';

type WalletType = 'whaile' | 'external' | null;

interface UnifiedWalletContextType {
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

export const UnifiedWalletProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const value: UnifiedWalletContextType = {
    walletType: null,
    address: null,
    signer: null,
    isConnected: false,
    isLoading: false,
    chainId: null,
    switchWalletType: async () => {},
    disconnectWallet: () => {},
    lockAllWallets: () => {},
    unlockWallet: () => {},
    isWalletLocked: false,
    externalAccount: null,
    isExternalConnected: false,
    privyAddress: null,
    isPrivyConnected: false,
  };

  return (
    <UnifiedWalletContext.Provider value={value}>
      {children}
    </UnifiedWalletContext.Provider>
  );
};

export const useUnifiedWallet = () => {
  const context = useContext(UnifiedWalletContext);
  if (!context) {
    throw new Error('useUnifiedWallet must be used within UnifiedWalletProvider');
  }
  return context;
};
