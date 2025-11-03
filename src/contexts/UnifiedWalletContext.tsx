import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { useLocalWallet } from './LocalWalletContext';
import { useNetwork } from './NetworkContext';
import { walletTypeStorage } from '@/utils/walletTypeStorage';

type WalletType = 'whaile' | 'external' | null;

interface UnifiedWalletContextType {
  walletType: WalletType;
  address: string | null;
  signer: ethers.Wallet | ethers.JsonRpcSigner | null;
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
  const localWallet = useLocalWallet();
  const { chainId: whAiLeChainId } = useNetwork();
  const [walletType, setWalletType] = useState<WalletType>(() => walletTypeStorage.getWalletType());
  const [isLoading, setIsLoading] = useState(false);

  // Update wallet type based on availability
  useEffect(() => {
    const preferences = walletTypeStorage.get();
    
    // Auto-activate WhAiLe wallet when it's created and unlocked
    if (localWallet.hasWallet && !localWallet.isLocked && walletType === null) {
      setWalletType('whaile');
      walletTypeStorage.setWalletType('whaile');
      return;
    }
    
    // If user prefers external but it's not connected, fall back to WhAiLe
    if (preferences.wallet_type_preference === 'external' && !isExternalConnected) {
      if (localWallet.hasWallet && !localWallet.isLocked) {
        setWalletType('whaile');
        walletTypeStorage.setWalletType('whaile');
      }
    }
  }, [localWallet.isLocked, localWallet.hasWallet, isExternalConnected, walletType]);

  const switchWalletType = async (type: WalletType) => {
    setIsLoading(true);
    try {
      if (type === 'whaile') {
        if (!localWallet.hasWallet) {
          throw new Error('WhAiLe wallet not created');
        }
        if (localWallet.isLocked) {
          throw new Error('WhAiLe wallet is locked');
        }
      } else if (type === 'external') {
        if (!isExternalConnected) {
          throw new Error('External wallet not connected');
        }
      }

      setWalletType(type);
      walletTypeStorage.setWalletType(type);
    } catch (error) {
      console.error('Error switching wallet type:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Determine active wallet properties
  const getActiveWallet = () => {
    if (walletType === 'external' && isExternalConnected) {
      console.log('🔗 [UNIFIED WALLET] Using external wallet with chainId:', externalChainId);
      return {
        address: externalAccount,
        signer: externalSigner,
        isConnected: true,
        chainId: externalChainId
      };
    } else if (walletType === 'whaile' && !localWallet.isLocked && localWallet.address) {
      console.log('🐋 [UNIFIED WALLET] Using WhAiLe wallet with chainId:', whAiLeChainId);
      return {
        address: localWallet.address,
        signer: localWallet.signer,
        isConnected: true,
        chainId: whAiLeChainId // ChainId dinâmico do NetworkContext
      };
    }
    console.log('❌ [UNIFIED WALLET] No wallet connected');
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
    isLoading: isLoading || localWallet.isLoading,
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
