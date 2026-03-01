import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { usePrivyWallet } from './PrivyWalletContext';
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
  const privyWallet = usePrivyWallet();
  const { chainId: whAiLeChainId } = useNetwork();
  const [walletType, setWalletType] = useState<WalletType>(() => walletTypeStorage.getWalletType());
  const [isLoading, setIsLoading] = useState(false);

  // ============================================================
  // REGRA FUNDAMENTAL: Wallet externa SEMPRE tem prioridade
  // quando conectada. My Wallet reflete a wallet ativa.
  // ============================================================
  useEffect(() => {
    if (isExternalConnected && externalAccount) {
      console.log('🔗 [UNIFIED] External wallet connected, switching to EXTERNAL mode');
      setWalletType('external');
      walletTypeStorage.setWalletType('external');
      return;
    }
    
    if (!isExternalConnected) {
      if (privyWallet.hasWallet && !privyWallet.isLocked) {
        console.log('🐳 [UNIFIED] Using Privy embedded WhAiLe wallet');
        setWalletType('whaile');
        walletTypeStorage.setWalletType('whaile');
      } else {
        console.log('❌ [UNIFIED] No wallet available');
        setWalletType(null);
      }
    }
  }, [isExternalConnected, externalAccount, privyWallet.hasWallet, privyWallet.isLocked]);

  const switchWalletType = async (type: WalletType) => {
    setIsLoading(true);
    try {
      if (type === 'whaile') {
        if (!privyWallet.hasWallet) throw new Error('WhAiLe wallet not created');
        if (privyWallet.isLocked) throw new Error('WhAiLe wallet is locked');
      } else if (type === 'external') {
        if (!isExternalConnected) throw new Error('External wallet not connected');
      }

      const previousType = walletType;
      setWalletType(type);
      walletTypeStorage.setWalletType(type);
      
      console.log(`🔄 [UNIFIED] Wallet type changed: ${previousType} → ${type}`);
      window.dispatchEvent(new CustomEvent('wallet-type-changed', {
        detail: { 
          newType: type, 
          previousType,
          newAddress: type === 'external' ? externalAccount : privyWallet.address
        }
      }));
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
    
    if (walletType === 'whaile' && !privyWallet.isLocked && privyWallet.address) {
      return {
        address: privyWallet.address,
        signer: privyWallet.signer,
        isConnected: true,
        chainId: whAiLeChainId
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
    isLoading: isLoading || privyWallet.isLoading,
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
