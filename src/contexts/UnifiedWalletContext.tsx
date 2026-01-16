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

  // ============================================================
  // REGRA FUNDAMENTAL: Wallet externa SEMPRE tem prioridade
  // quando conectada. My Wallet reflete a wallet ativa.
  // ============================================================
  useEffect(() => {
    // PRIORIDADE 1: Se wallet externa está conectada, SEMPRE usar ela
    if (isExternalConnected && externalAccount) {
      console.log('🔗 [UNIFIED] External wallet connected, switching to EXTERNAL mode');
      console.log('🔗 [UNIFIED] Address:', externalAccount);
      setWalletType('external');
      walletTypeStorage.setWalletType('external');
      return;
    }
    
    // PRIORIDADE 2: Se wallet externa NÃO está conectada, usar WhAiLe local
    if (!isExternalConnected) {
      if (localWallet.hasWallet && !localWallet.isLocked) {
        console.log('🐳 [UNIFIED] Using local WhAiLe wallet');
        setWalletType('whaile');
        walletTypeStorage.setWalletType('whaile');
      } else {
        console.log('❌ [UNIFIED] No wallet available');
        setWalletType(null);
      }
    }
  }, [isExternalConnected, externalAccount, localWallet.hasWallet, localWallet.isLocked]);

  // Debug log para troubleshooting
  useEffect(() => {
    console.log('📊 [UNIFIED WALLET] Current State:', {
      walletType,
      isExternalConnected,
      externalAccount: externalAccount?.slice(0, 10),
      hasLocalWallet: localWallet.hasWallet,
      isLocalLocked: localWallet.isLocked,
      externalChainId
    });
  }, [walletType, isExternalConnected, externalAccount, localWallet.hasWallet, localWallet.isLocked, externalChainId]);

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

      const previousType = walletType;
      setWalletType(type);
      walletTypeStorage.setWalletType(type);
      
      // 🔥 CRITICAL: Dispatch event to force all balance hooks to refresh
      console.log(`🔄 [UNIFIED] Wallet type changed: ${previousType} → ${type}`);
      window.dispatchEvent(new CustomEvent('wallet-type-changed', {
        detail: { 
          newType: type, 
          previousType,
          newAddress: type === 'external' ? externalAccount : localWallet.address
        }
      }));
    } catch (error) {
      console.error('Error switching wallet type:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // Determine active wallet properties based on current walletType
  const getActiveWallet = () => {
    // Estado B: Wallet externa conectada - modo espelho
    if (walletType === 'external' && isExternalConnected && externalAccount) {
      console.log('🔗 [UNIFIED WALLET] Active: EXTERNAL (MetaMask) chainId:', externalChainId);
      return {
        address: externalAccount,
        signer: externalSigner,
        isConnected: true,
        chainId: externalChainId
      };
    } 
    
    // Estado A: Wallet interna WhAiLe
    if (walletType === 'whaile' && !localWallet.isLocked && localWallet.address) {
      console.log('🐋 [UNIFIED WALLET] Active: WHAILE (Local) chainId:', whAiLeChainId);
      return {
        address: localWallet.address,
        signer: localWallet.signer,
        isConnected: true,
        chainId: whAiLeChainId
      };
    }

    // Nenhuma wallet ativa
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
