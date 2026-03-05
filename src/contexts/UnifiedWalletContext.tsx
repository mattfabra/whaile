import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { useNetwork } from './NetworkContext';
import { walletTypeStorage } from '@/utils/walletTypeStorage';

type WalletType = 'external' | null;

interface UnifiedWalletContextType {
  walletType: WalletType;
  address: string | null;
  signer: ethers.JsonRpcSigner | null;
  isConnected: boolean;
  isLoading: boolean;
  chainId: number | null;
  switchWalletType: (type: WalletType) => Promise<void>;
  externalAccount: string | null;
  externalSigner: ethers.JsonRpcSigner | null;
  isExternalConnected: boolean;
}

const UnifiedWalletContext = createContext<UnifiedWalletContextType | undefined>(undefined);

interface UnifiedWalletProviderProps {
  children: ReactNode;
  externalAccount?: string | null;
  externalSigner?: ethers.JsonRpcSigner | null;
  isExternalConnected?: boolean;
  externalChainId?: number | null;
}

export const UnifiedWalletProvider: React.FC<UnifiedWalletProviderProps> = ({ 
  children,
  externalAccount = null,
  externalSigner = null,
  isExternalConnected = false,
  externalChainId = null
}) => {
  const { chainId: networkChainId } = useNetwork();
  const [walletType, setWalletType] = useState<WalletType>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isExternalConnected && externalAccount) {
      console.log('🔗 [UNIFIED] External wallet connected');
      setWalletType('external');
      walletTypeStorage.setWalletType('external');
    } else {
      console.log('❌ [UNIFIED] No wallet available');
      setWalletType(null);
    }
  }, [isExternalConnected, externalAccount]);

  const switchWalletType = async (type: WalletType) => {
    setIsLoading(true);
    try {
      if (type === 'external') {
        if (!isExternalConnected) throw new Error('External wallet not connected');
      }
      setWalletType(type);
      walletTypeStorage.setWalletType(type);
      console.log(`🔄 [UNIFIED] Wallet type changed to: ${type}`);
    } catch (error) {
      console.error('Error switching wallet type:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const getActiveWallet = () => {
    if (walletType === 'external' && isExternalConnected && externalAccount) {
      return {
        address: externalAccount,
        signer: externalSigner,
        isConnected: true,
        chainId: externalChainId
      };
    }

    return {
      address: null,
      signer: null,
      isConnected: false,
      chainId: null
    };
  };

  const activeWallet = getActiveWallet();

  const value: UnifiedWalletContextType = {
    walletType,
    address: activeWallet.address,
    signer: activeWallet.signer,
    isConnected: activeWallet.isConnected,
    chainId: activeWallet.chainId,
    isLoading,
    switchWalletType,
    externalAccount,
    externalSigner,
    isExternalConnected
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
