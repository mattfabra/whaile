import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { useNetwork } from './NetworkContext';
import { walletTypeStorage } from '@/utils/walletTypeStorage';

type WalletType = 'whaile' | 'external' | null;

interface UnifiedWalletContextType {
  walletType: WalletType;
  address: string | null;
  signer: ethers.JsonRpcSigner | null;
  isConnected: boolean;
  isLoading: boolean;
  chainId: number | null;
  switchWalletType: (type: WalletType) => Promise<void>;
  disconnectWallet: () => void;
  lockAllWallets: () => void;
  unlockWallet: () => void;
  isWalletLocked: boolean;
  externalAccount: string | null;
  externalSigner: ethers.JsonRpcSigner | null;
  isExternalConnected: boolean;
  privyAddress: string | null;
  privySigner: ethers.JsonRpcSigner | null;
  isPrivyConnected: boolean;
}

const UnifiedWalletContext = createContext<UnifiedWalletContextType | undefined>(undefined);

interface UnifiedWalletProviderProps {
  children: ReactNode;
  externalAccount?: string | null;
  externalSigner?: ethers.JsonRpcSigner | null;
  isExternalConnected?: boolean;
  externalChainId?: number | null;
  privyAddress?: string | null;
  privySigner?: ethers.JsonRpcSigner | null;
  isPrivyConnected?: boolean;
  privyChainId?: number | null;
}

export const UnifiedWalletProvider: React.FC<UnifiedWalletProviderProps> = ({ 
  children,
  externalAccount = null,
  externalSigner = null,
  isExternalConnected = false,
  externalChainId = null,
  privyAddress = null,
  privySigner = null,
  isPrivyConnected = false,
  privyChainId = null,
}) => {
  const { chainId: networkChainId } = useNetwork();
  const [walletType, setWalletType] = useState<WalletType>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isManuallyLocked, setIsManuallyLocked] = useState(false);

  // Auto-detect wallet type based on connections (skip if manually locked)
  useEffect(() => {
    if (isManuallyLocked) {
      console.log('🔒 [UNIFIED] Wallet is manually locked, skipping auto-detect');
      return;
    }
    if (isExternalConnected && externalAccount) {
      console.log('🔗 [UNIFIED] External wallet connected');
      setWalletType('external');
      walletTypeStorage.setWalletType('external');
    } else if (isPrivyConnected && privyAddress) {
      console.log('🐳 [UNIFIED] WhAiLe wallet connected');
      setWalletType('whaile');
      walletTypeStorage.setWalletType('whaile');
    } else {
      console.log('❌ [UNIFIED] No wallet available');
      setWalletType(null);
    }
  }, [isExternalConnected, externalAccount, isPrivyConnected, privyAddress, isManuallyLocked]);

  // Dispatch wallet-type-changed event on transitions
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('wallet-type-changed', { detail: { walletType } }));
  }, [walletType]);

  const switchWalletType = async (type: WalletType) => {
    setIsLoading(true);
    try {
      if (type === 'external' && !isExternalConnected) {
        throw new Error('External wallet not connected');
      }
      if (type === 'whaile' && !isPrivyConnected) {
        throw new Error('WhAiLe wallet not connected');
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

  const disconnectWallet = () => {
    console.log('🔒 [UNIFIED] Disconnecting active wallet');
    setWalletType(null);
    walletTypeStorage.setWalletType(null);
  };

  const lockAllWallets = () => {
    console.log('🔒 [UNIFIED] Locking all wallets');
    setIsManuallyLocked(true);
    setWalletType(null);
    walletTypeStorage.setWalletType(null);
    localStorage.removeItem('walletConnected');
  };

  const unlockWallet = () => {
    console.log('🔓 [UNIFIED] Unlocking wallet');
    setIsManuallyLocked(false);
    // Re-detect active wallet
    if (isExternalConnected && externalAccount) {
      setWalletType('external');
      walletTypeStorage.setWalletType('external');
    } else if (isPrivyConnected && privyAddress) {
      setWalletType('whaile');
      walletTypeStorage.setWalletType('whaile');
    }
  };

  const isWalletLocked = isManuallyLocked && (isPrivyConnected || isExternalConnected);

  const getActiveWallet = () => {
    if (walletType === 'external' && isExternalConnected && externalAccount) {
      return {
        address: externalAccount,
        signer: externalSigner,
        isConnected: true,
        chainId: externalChainId
      };
    }

    if (walletType === 'whaile' && isPrivyConnected && privyAddress) {
      return {
        address: privyAddress,
        signer: privySigner,
        isConnected: true,
        chainId: privyChainId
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
    disconnectWallet,
    lockAllWallets,
    unlockWallet,
    isWalletLocked,
    externalAccount,
    externalSigner,
    isExternalConnected,
    privyAddress,
    privySigner,
    isPrivyConnected,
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
