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
  connectWallet: () => void;
  user: any;
  // External wallet info (non-embedded)
  externalAddress: string | null;
  externalSigner: ethers.JsonRpcSigner | null;
  externalProvider: ethers.BrowserProvider | null;
  externalChainId: number | null;
  isExternalConnected: boolean;
  disconnectExternalWallet: () => void;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { ready, authenticated, login, logout, connectWallet, user } = usePrivy();
  const { wallets } = useWallets();
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);

  // External wallet state
  const [externalSigner, setExternalSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [externalProvider, setExternalProvider] = useState<ethers.BrowserProvider | null>(null);
  const [externalChainId, setExternalChainId] = useState<number | null>(null);

  const embeddedWallet = useMemo(() => {
    return getEmbeddedConnectedWallet(wallets);
  }, [wallets]);

  // Find first non-embedded connected wallet
  const externalWallet = useMemo(() => {
    return wallets.find(w => w.walletClientType !== 'privy' && w.connectorType !== 'embedded');
  }, [wallets]);

  const address = embeddedWallet?.address ?? null;
  const externalAddress = externalWallet?.address ?? null;
  const isExternalConnected = !!externalWallet?.address;

  // Setup embedded wallet provider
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
        console.error('[PrivyWallet] Error setting up embedded provider:', error);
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

  // Setup external wallet provider
  useEffect(() => {
    let cancelled = false;

    const setupExternalProvider = async () => {
      if (!externalWallet) {
        setExternalSigner(null);
        setExternalProvider(null);
        setExternalChainId(null);
        return;
      }

      try {
        const eip1193Provider = await externalWallet.getEthereumProvider();
        const browserProvider = new ethers.BrowserProvider(eip1193Provider);
        const walletSigner = await browserProvider.getSigner();
        const network = await browserProvider.getNetwork();

        if (!cancelled) {
          setExternalProvider(browserProvider);
          setExternalSigner(walletSigner);
          setExternalChainId(Number(network.chainId));
          console.log(`🔗 [PrivyWallet] External wallet connected: ${externalWallet.address} (${externalWallet.walletClientType})`);
        }
      } catch (error) {
        console.error('[PrivyWallet] Error setting up external provider:', error);
        if (!cancelled) {
          setExternalSigner(null);
          setExternalProvider(null);
          setExternalChainId(null);
        }
      }
    };

    setupExternalProvider();
    return () => { cancelled = true; };
  }, [externalWallet]);

  const disconnectExternalWallet = () => {
    if (externalWallet) {
      externalWallet.disconnect();
    }
    setExternalSigner(null);
    setExternalProvider(null);
    setExternalChainId(null);
  };

  const value: PrivyWalletContextType = {
    isAuthenticated: authenticated,
    isReady: ready,
    address,
    signer,
    provider,
    chainId,
    login,
    logout,
    connectWallet,
    user,
    externalAddress,
    externalSigner,
    externalProvider,
    externalChainId,
    isExternalConnected,
    disconnectExternalWallet,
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
