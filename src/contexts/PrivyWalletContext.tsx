import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { usePrivy, useWallets, getEmbeddedConnectedWallet } from '@privy-io/react-auth';
import { ethers } from 'ethers';

interface PrivyWalletContextType {
  isAuthenticated: boolean;
  isReady: boolean;
  address: string | null;
  signer: ethers.JsonRpcSigner | null;
  provider: ethers.BrowserProvider | null;
  chainId: number | null;
  login: () => void;
  logout: () => Promise<void>;
  user: any;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, user } = usePrivy();
  const { wallets } = useWallets();
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);

  const embeddedWallet = useMemo(() => {
    return getEmbeddedConnectedWallet(wallets);
  }, [wallets]);

  const address = embeddedWallet?.address ?? null;

  useEffect(() => {
    let cancelled = false;

    const setupProvider = async () => {
      if (!embeddedWallet) {
        setSigner(null);
        setProvider(null);
        setChainId(null);
        return;
      }

      try {
        const eip1193Provider = await embeddedWallet.getEthereumProvider();
        const browserProvider = new ethers.BrowserProvider(eip1193Provider);
        const walletSigner = await browserProvider.getSigner();
        const network = await browserProvider.getNetwork();

        if (!cancelled) {
          setProvider(browserProvider);
          setSigner(walletSigner);
          setChainId(Number(network.chainId));
        }
      } catch (error) {
        console.error('[PrivyWallet] Error setting up provider:', error);
        if (!cancelled) {
          setSigner(null);
          setProvider(null);
          setChainId(null);
        }
      }
    };

    setupProvider();
    return () => { cancelled = true; };
  }, [embeddedWallet]);

  const value: PrivyWalletContextType = {
    isAuthenticated: authenticated,
    isReady: ready,
    address,
    signer,
    provider,
    chainId,
    login,
    logout,
    user,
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
