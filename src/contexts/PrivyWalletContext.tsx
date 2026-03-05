/**
 * PrivyWalletContext — Substitui LocalWalletContext usando infraestrutura Privy (MPC).
 * Para o usuário, continua sendo "WhAiLe Wallet". Privy é invisível.
 * 
 * Gracefully degrades when Privy SDK is unavailable (e.g., iframe environments).
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { getNetworkService } from '@/services/wallet/networkService';

interface PrivyWalletContextType {
  address: string | null;
  balance: string | null;
  mnemonic: string | null;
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
  privyAvailable: boolean;
}

const PrivyWalletContext = createContext<PrivyWalletContextType | undefined>(undefined);

// Inner provider that uses Privy hooks (only rendered when PrivyProvider is present)
const PrivyWalletProviderWithHooks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Dynamic import of hooks to avoid crash when PrivyProvider is absent
  const { usePrivy, useWallets } = require('@privy-io/react-auth');
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const networkService = getNetworkService();

  const embeddedWallet = wallets.find((w: any) => w.walletClientType === 'privy');
  const address = embeddedWallet?.address ?? null;
  const hasWallet = authenticated && !!embeddedWallet;
  const isLocked = !authenticated;
  const isLoading = !ready;

  useEffect(() => {
    let cancelled = false;
    const setupSigner = async () => {
      if (!embeddedWallet) { setSigner(null); return; }
      try {
        const ethereumProvider = await embeddedWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(ethereumProvider);
        const walletSigner = await provider.getSigner();
        if (!cancelled) setSigner(walletSigner);
      } catch (error) {
        console.error('[PrivyWallet] Error creating signer:', error);
        if (!cancelled) setSigner(null);
      }
    };
    setupSigner();
    return () => { cancelled = true; };
  }, [embeddedWallet?.address]);

  useEffect(() => {
    const unsubscribe = networkService.onNetworkChange(async () => {
      if (!embeddedWallet) return;
      try {
        const ethereumProvider = await embeddedWallet.getEthereumProvider();
        const provider = new ethers.BrowserProvider(ethereumProvider);
        setSigner(await provider.getSigner());
      } catch (error) {
        console.error('[PrivyWallet] Error reconnecting signer:', error);
        setSigner(null);
      }
    });
    return () => unsubscribe();
  }, [embeddedWallet?.address]);

  useEffect(() => {
    const updateBalance = async () => {
      if (!address || isLocked) { setBalance(null); return; }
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

  const createWallet = useCallback(async () => {
    console.log('[PrivyWallet] Calling Privy login() to create embedded wallet...');
    await login();
    // After login, Privy auto-creates embedded wallet (createOnLogin: 'all-users')
    // The wallet will appear in the wallets array after auth completes
    return { mnemonic: '', address: embeddedWallet?.address || '' };
  }, [login, embeddedWallet?.address]);

  const unlockWallet = useCallback(async () => { login(); }, [login]);
  const lockWallet = useCallback(() => { logout(); setSigner(null); setBalance(null); }, [logout]);
  const recoverWallet = useCallback(async () => {
    console.warn('[PrivyWallet] recoverWallet no-op — Privy manages recovery via MPC');
  }, []);
  const deleteWallet = useCallback(async () => { await logout(); setSigner(null); setBalance(null); }, [logout]);
  const signMessage = useCallback(async (message: string) => {
    if (!signer) throw new Error('Wallet não disponível');
    return await signer.signMessage(message);
  }, [signer]);

  return (
    <PrivyWalletContext.Provider value={{
      address, balance, mnemonic: null, isLocked, hasWallet, isLoading, signer,
      createWallet, unlockWallet, lockWallet, recoverWallet, deleteWallet, signMessage,
      privyAvailable: true,
    }}>
      {children}
    </PrivyWalletContext.Provider>
  );
};

// Fallback provider when Privy is not available (iframe, missing config, etc.)
const PrivyWalletProviderFallback: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const noopWarn = useCallback(async () => {
    console.warn('[PrivyWallet] Privy not available — check VITE_PRIVY_APP_ID configuration');
  }, []);

  return (
    <PrivyWalletContext.Provider value={{
      address: null, balance: null, mnemonic: null,
      isLocked: true, hasWallet: false, isLoading: false, signer: null,
      createWallet: async () => {
        console.error('[PrivyWallet] Cannot create wallet — Privy SDK not initialized.');
        throw new Error('Privy SDK not initialized');
      },
      unlockWallet: noopWarn,
      lockWallet: () => {},
      recoverWallet: noopWarn,
      deleteWallet: noopWarn,
      signMessage: async () => { throw new Error('Privy not available — configure VITE_PRIVY_APP_ID'); },
      privyAvailable: false,
    }}>
      {children}
    </PrivyWalletContext.Provider>
  );
};

// Main provider — tries Privy hooks, falls back gracefully
export const PrivyWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [useHooks, setUseHooks] = useState(true);

  // Check if we're inside a PrivyProvider by trying to use the context
  useEffect(() => {
    try {
      const { usePrivy } = require('@privy-io/react-auth');
      // If the module loads, we'll try rendering with hooks
    } catch {
      setUseHooks(false);
    }
  }, []);

  if (!useHooks) {
    return <PrivyWalletProviderFallback>{children}</PrivyWalletProviderFallback>;
  }

  return (
    <PrivyHooksBoundary fallback={<PrivyWalletProviderFallback>{children}</PrivyWalletProviderFallback>}>
      <PrivyWalletProviderWithHooks>{children}</PrivyWalletProviderWithHooks>
    </PrivyHooksBoundary>
  );
};

// Error boundary for hook-level crashes
class PrivyHooksBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error) {
    console.warn('[PrivyHooksBoundary] Privy hooks crashed, using fallback:', error.message);
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export const usePrivyWallet = () => {
  const context = useContext(PrivyWalletContext);
  if (!context) {
    throw new Error('usePrivyWallet must be used within PrivyWalletProvider');
  }
  return context;
};

/** @deprecated Use usePrivyWallet() instead. */
export const useLocalWallet = usePrivyWallet;
