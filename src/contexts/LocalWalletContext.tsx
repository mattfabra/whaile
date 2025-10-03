import React, { createContext, useContext, useState, useEffect } from 'react';
import { LocalWalletService } from '@/services/wallet/localWalletService';
import { SecureStorage } from '@/services/wallet/secureStorage';
import { ethers } from 'ethers';
import { toast } from 'sonner';

interface LocalWalletContextType {
  address: string | null;
  isLocked: boolean;
  hasWallet: boolean;
  isLoading: boolean;
  signer: ethers.Wallet | null;
  createWallet: (password: string) => Promise<{ mnemonic: string; address: string }>;
  unlockWallet: (password: string) => Promise<void>;
  lockWallet: () => void;
  recoverWallet: (mnemonic: string, password: string) => Promise<void>;
  deleteWallet: () => Promise<void>;
  signMessage: (message: string) => Promise<string>;
}

const LocalWalletContext = createContext<LocalWalletContextType | undefined>(undefined);

export const LocalWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [address, setAddress] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(true);
  const [hasWallet, setHasWallet] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [privateKey, setPrivateKey] = useState<string | null>(null);
  const [signer, setSigner] = useState<ethers.Wallet | null>(null);

  // Check if wallet exists on mount
  useEffect(() => {
    const checkWallet = async () => {
      try {
        const exists = await SecureStorage.hasWallet();
        setHasWallet(exists);
        setIsLocked(exists);
      } catch (error) {
        console.error('Error checking wallet:', error);
      }
    };
    checkWallet();
  }, []);

  // Cria signer quando tiver privateKey
  useEffect(() => {
    if (privateKey) {
      try {
        const provider = new ethers.JsonRpcProvider('https://eth-mainnet.g.alchemy.com/v2/demo');
        const walletSigner = LocalWalletService.createSigner(privateKey, provider);
        setSigner(walletSigner);
      } catch (error) {
        console.error('Erro ao criar signer:', error);
        setSigner(null);
      }
    } else {
      setSigner(null);
    }
  }, [privateKey]);

  const createWallet = async (password: string): Promise<{ mnemonic: string; address: string }> => {
    try {
      const walletData = LocalWalletService.generateWallet();
      
      await SecureStorage.saveWallet(walletData.privateKey, password);
      
      setPrivateKey(walletData.privateKey);
      setAddress(walletData.address);
      setHasWallet(true);
      setIsLocked(false);

      return {
        mnemonic: walletData.mnemonic,
        address: walletData.address
      };
    } catch (error) {
      console.error('Erro ao criar wallet:', error);
      toast.error('Erro ao criar wallet');
      throw error;
    }
  };

  const unlockWallet = async (password: string): Promise<void> => {
    try {
      const loadedPrivateKey = await SecureStorage.loadWallet(password);
      const wallet = new ethers.Wallet(loadedPrivateKey);
      
      setPrivateKey(loadedPrivateKey);
      setAddress(wallet.address);
      setIsLocked(false);
      
      toast.success('Wallet desbloqueada');
    } catch (error) {
      console.error('Erro ao desbloquear wallet:', error);
      toast.error('Senha incorreta');
      throw error;
    }
  };

  const lockWallet = () => {
    setPrivateKey(null);
    setAddress(null);
    setIsLocked(true);
    setSigner(null);
    toast.success('Wallet bloqueada');
  };

  const recoverWallet = async (mnemonic: string, password: string): Promise<void> => {
    try {
      if (!LocalWalletService.isValidMnemonic(mnemonic)) {
        throw new Error('Seed phrase inválida');
      }

      const walletData = LocalWalletService.importFromMnemonic(mnemonic);
      
      await SecureStorage.saveWallet(walletData.privateKey, password);
      
      setPrivateKey(walletData.privateKey);
      setAddress(walletData.address);
      setHasWallet(true);
      setIsLocked(false);
      
      toast.success('Wallet recuperada com sucesso');
    } catch (error) {
      console.error('Erro ao recuperar wallet:', error);
      toast.error('Erro ao recuperar wallet');
      throw error;
    }
  };

  const deleteWallet = async (): Promise<void> => {
    try {
      await SecureStorage.removeWallet();
      setPrivateKey(null);
      setAddress(null);
      setHasWallet(false);
      setIsLocked(true);
      setSigner(null);
      toast.success('Wallet removida');
    } catch (error) {
      console.error('Erro ao remover wallet:', error);
      toast.error('Erro ao remover wallet');
      throw error;
    }
  };

  const signMessage = async (message: string): Promise<string> => {
    if (!privateKey) {
      throw new Error('Wallet bloqueada');
    }
    return await LocalWalletService.signMessage(privateKey, message);
  };

  return (
    <LocalWalletContext.Provider
      value={{
        address,
        isLocked,
        hasWallet,
        isLoading,
        signer,
        createWallet,
        unlockWallet,
        lockWallet,
        recoverWallet,
        deleteWallet,
        signMessage
      }}
    >
      {children}
    </LocalWalletContext.Provider>
  );
};

export const useLocalWallet = () => {
  const context = useContext(LocalWalletContext);
  if (!context) {
    throw new Error('useLocalWallet must be used within LocalWalletProvider');
  }
  return context;
};
