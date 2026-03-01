/**
 * PrivyWalletContext — Substitui LocalWalletContext usando infraestrutura Privy (MPC).
 * Para o usuário, continua sendo "WhAiLe Wallet". Privy é invisível.
 * 
 * Expõe a MESMA interface que LocalWalletContext para manter compatibilidade
 * com todos os consumidores existentes.
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { ethers } from 'ethers';
import { getNetworkService } from '@/services/wallet/networkService';

interface PrivyWalletContextType {
  address: string | null;
  balance: string | null;
  mnemonic: string | null; // Always null — Privy manages keys via MPC
  isLocked: boolean;
  hasWallet: boolean;
  isLoading: boolean;
  signer: ethers.JsonRpcSigner | null;
  createWallet: (password?: string) => Promise<{ mnemonic: string; address: string }>;
  unlockWallet: (password?: string) => Promise<void>;
  lockWallet: () => void;
  recoverWallet: (mnemonic: string, password: string) => Promise<void>;
  deleteWallet: () => Promise<void>;
  signMessage: (message: string) => Promise<string>;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const networkService = getNetworkService();

  // Find embedded wallet (created by Privy)
  const embeddedWallet = wallets.find(w => w.walletClientType === 'privy');
  const address = embeddedWallet?.address ?? null;
  const hasWallet = authenticated && !!embeddedWallet;
  const isLocked = !authenticated;
  const isLoading = !ready;

  // Create/update signer when embedded wallet or network changes
  useEffect(() => {
    let cancelled = false;

    const setupSigner = async () => {
      if (!embeddedWallet) {
        setSigner(null);
        return;
      }

      try {
        const ethereumProvider = await embeddedWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(ethereumProvider);
        const walletSigner = await provider.getSigner();
        if (!cancelled) {
          setSigner(walletSigner);
        }
      } catch (error) {
        console.error('[PrivyWallet] Error creating signer:', error);
        if (!cancelled) setSigner(null);
      }
    };

    setupSigner();
    return () => { cancelled = true; };
  }, [embeddedWallet?.address]);

  // Reconnect signer on network change
  useEffect(() => {
    const unsubscribe = networkService.onNetworkChange(async () => {
      if (!embeddedWallet) return;
      try {
        const ethereumProvider = await embeddedWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(ethereumProvider);
        const walletSigner = await provider.getSigner();
        setSigner(walletSigner);
      } catch (error) {
        console.error('[PrivyWallet] Error reconnecting signer:', error);
        setSigner(null);
      }
    });
    return () => unsubscribe();
  }, [embeddedWallet?.address]);

  // Update balance
  useEffect(() => {
    const updateBalance = async () => {
      if (!address || isLocked) {
        setBalance(null);
        return;
      }
      try {
        const provider = networkService.getProviderSync();
        const bal = await provider.getBalance(address);
        setBalance(ethers.formatEther(bal));
      } catch (error) {
        console.error('[PrivyWallet] Error fetching balance:', error);
      }
    };

    updateBalance();
    const interval = setInterval(updateBalance, 10000);
    return () => clearInterval(interval);
  }, [address, isLocked]);

  // createWallet → triggers Privy login (email/Google), embedded wallet created automatically
  const createWallet = useCallback(async (_password?: string): Promise<{ mnemonic: string; address: string }> => {
    try {
      login();
      // Privy login is async via modal — we return a placeholder.
      // The actual wallet will appear in the wallets array after auth completes.
      return { mnemonic: '', address: '' };
    } catch (error) {
      console.error('[PrivyWallet] Error creating wallet:', error);
      throw error;
    }
  }, [login]);

  // unlockWallet → triggers Privy login
  const unlockWallet = useCallback(async (_password?: string): Promise<void> => {
    try {
      login();
    } catch (error) {
      console.error('[PrivyWallet] Error unlocking wallet:', error);
      throw error;
    }
  }, [login]);

  // lockWallet → Privy logout
  const lockWallet = useCallback(() => {
    logout();
    setSigner(null);
    setBalance(null);
  }, [logout]);

  // recoverWallet → no-op (Privy handles recovery via MPC)
  const recoverWallet = useCallback(async (_mnemonic: string, _password: string): Promise<void> => {
    console.warn('[PrivyWallet] recoverWallet is a no-op — Privy manages key recovery via MPC');
  }, []);

  // deleteWallet → logout (Privy manages wallet lifecycle)
  const deleteWallet = useCallback(async (): Promise<void> => {
    await logout();
    setSigner(null);
    setBalance(null);
  }, [logout]);

  // signMessage
  const signMessage = useCallback(async (message: string): Promise<string> => {
    if (!signer) throw new Error('Wallet não disponível');
    return await signer.signMessage(message);
  }, [signer]);

  return (
    <PrivyWalletContext.Provider
      value={{
        address,
        balance,
        mnemonic: null, // Privy — no mnemonic exposed
        isLocked,
        hasWallet,
        isLoading,
        signer,
        createWallet,
        unlockWallet,
        lockWallet,
        recoverWallet,
        deleteWallet,
        signMessage,
      }}
    >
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

/**
 * @deprecated Use usePrivyWallet() instead.
 * Alias mantido para compatibilidade durante migração.
 */
export const useLocalWallet = usePrivyWallet;
