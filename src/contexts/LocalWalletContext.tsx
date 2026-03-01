/**
 * @deprecated Use PrivyWalletContext instead.
 * This module is preserved for rollback purposes only.
 * All consumers should import from '@/contexts/PrivyWalletContext'.
 */
import React, { createContext, useContext, useState, useEffect } from 'react';
import { LocalWalletService } from '@/services/wallet/localWalletService';
import { SecureStorage } from '@/services/wallet/secureStorage';
import { SecurityService } from '@/services/wallet/securityService';
import { getNetworkService } from '@/services/wallet/networkService';
import { ethers } from 'ethers';
import { toast } from 'sonner';

interface LocalWalletContextType {
  address: string | null;
  balance: string | null;
  mnemonic: string | null;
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
  const [balance, setBalance] = useState<string | null>(null);
  const [mnemonic, setMnemonic] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(true);
  const [hasWallet, setHasWallet] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [privateKey, setPrivateKey] = useState<string | null>(null);
  const [signer, setSigner] = useState<ethers.Wallet | null>(null);
  const networkService = getNetworkService();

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

  // Cria signer quando tiver privateKey - conectado à rede atual
  useEffect(() => {
    if (privateKey) {
      try {
        const provider = networkService.getProviderSync();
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

  // Reconecta signer quando a rede mudar
  useEffect(() => {
    const unsubscribe = networkService.onNetworkChange((networkKey) => {
      console.log('Network changed, reconnecting signer...', networkKey);
      if (privateKey) {
        try {
          const provider = networkService.getProviderSync();
          const walletSigner = LocalWalletService.createSigner(privateKey, provider);
          setSigner(walletSigner);
        } catch (error) {
          console.error('Erro ao reconectar signer após mudança de rede:', error);
          setSigner(null);
        }
      }
    });

    return () => unsubscribe();
  }, [privateKey]);

  // Atualiza balance quando address ou rede mudam
  useEffect(() => {
    const updateBalance = async () => {
      if (address && !isLocked) {
        try {
          const provider = networkService.getProviderSync();
          const balance = await provider.getBalance(address);
          setBalance(ethers.formatEther(balance));
        } catch (error) {
          console.error('Erro ao buscar balance:', error);
        }
      } else {
        setBalance(null);
      }
    };
    
    updateBalance();
    const interval = setInterval(updateBalance, 10000); // Atualiza a cada 10s
    return () => clearInterval(interval);
  }, [address, isLocked]);

  const createWallet = async (password: string): Promise<{ mnemonic: string; address: string }> => {
    try {
      const walletData = LocalWalletService.generateWallet();
      
      await SecureStorage.saveWallet(walletData.privateKey, password);
      
      setPrivateKey(walletData.privateKey);
      setAddress(walletData.address);
      setMnemonic(walletData.mnemonic);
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
    // Verifica status de segurança
    const securityStatus = await SecurityService.getSecurityStatus();
    
    if (securityStatus.requiresSeedPhrase) {
      toast.error('Limite de tentativas excedido. Use a opção "Recuperar com Seed Phrase"');
      throw new Error('Seed phrase required');
    }
    
    if (securityStatus.isLocked && securityStatus.lockoutEndsAt) {
      const remainingMs = securityStatus.lockoutEndsAt - Date.now();
      const remainingMin = Math.ceil(remainingMs / 60000);
      toast.error(`Muitas tentativas. Tente novamente em ${remainingMin} minuto(s)`);
      throw new Error('Account locked');
    }

    // Calcula delay progressivo
    const failedAttempts = 5 - securityStatus.remainingAttempts;
    const delay = SecurityService.getProgressiveDelay(failedAttempts);
    
    if (delay > 0) {
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    try {
      const loadedPrivateKey = await SecureStorage.loadWallet(password);
      const wallet = new ethers.Wallet(loadedPrivateKey);
      
      setPrivateKey(loadedPrivateKey);
      setAddress(wallet.address);
      setIsLocked(false);
      
      // Nota: mnemonic não é recuperável do storage encriptado
      // apenas mantém disponível se foi setado no createWallet ou recoverWallet
      setMnemonic(null);
      
      // Reseta tentativas falhas após sucesso
      await SecurityService.resetFailedAttempts();
      SecurityService.updateLastActivity();
      
      toast.success('Wallet desbloqueada com sucesso!');
    } catch (error) {
      // Registra tentativa falhada
      await SecurityService.recordFailedAttempt();
      
      console.error('Erro ao desbloquear wallet:', error);
      throw error;
    }
  };

  const lockWallet = () => {
    setPrivateKey(null);
    setAddress(null);
    setBalance(null);
    setMnemonic(null);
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
      setMnemonic(mnemonic);
      setHasWallet(true);
      setIsLocked(false);
      
      // Reseta sistema de segurança após recuperação
      await SecurityService.resetSecurity();
      SecurityService.updateLastActivity();
      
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
      setBalance(null);
      setMnemonic(null);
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
        balance,
        mnemonic,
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
