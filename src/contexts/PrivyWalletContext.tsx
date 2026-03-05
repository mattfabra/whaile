/**
 * PrivyWalletContext — "WhAiLe Wallet" powered by Privy MPC infrastructure.
 * Privy branding is invisible to the user.
 * 
 * Rewritten: clean separation between SDK-ready and fallback states.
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

// ─── Provider with active Privy hooks ────────────────────────────────
const PrivyWalletProviderWithHooks: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { usePrivy, useWallets } = require('@privy-io/react-auth');
  const { ready, authenticated, login, logout } = usePrivy();
  const { wallets } = useWallets();
  const [balance, setBalance] = useState<string | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);

  const embeddedWallet = wallets.find((w: any) => w.walletClientType === 'privy');
  const address = embeddedWallet?.address ?? null;
  const hasWallet = authenticated && !!embeddedWallet;
  const isLocked = !authenticated;
  const isLoading = !ready;

  // Setup signer when embedded wallet changes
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

  // Update signer on network change
  useEffect(() => {
    const networkService = getNetworkService();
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

  // Balance polling
  useEffect(() => {
    const networkService = getNetworkService();
    const updateBalance = async () => {
      if (!address || isLocked) { setBalance(null); return; }
      try {
        const provider = networkService.getProviderSync();
        const bal = await provider.getBalance(address);
        setBalance(ethers.formatEther(bal));
      } catch {
        // Silently fail — RPC issues are common
      }
    };
    updateBalance();
    const interval = setInterval(updateBalance, 15000);
    return () => clearInterval(interval);
  }, [address, isLocked]);

  const createWallet = useCallback(async () => {
    console.log('[PrivyWallet] Opening Privy login to create embedded wallet...');
    login();
    // Privy will open its modal. After auth, the embedded wallet is auto-created.
    // We return empty values because the wallet appears asynchronously via the wallets hook.
    return { mnemonic: '', address: '' };
  }, [login]);

  const unlockWallet = useCallback(async () => { login(); }, [login]);
  const lockWallet = useCallback(() => { logout(); setSigner(null); setBalance(null); }, [logout]);
  const recoverWallet = useCallback(async () => {
    console.warn('[PrivyWallet] recoverWallet is a no-op — Privy manages recovery via MPC');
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

// ─── Fallback provider (Privy not available) ─────────────────────────
const PrivyWalletProviderFallback: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const noop = useCallback(async () => {}, []);

  return (
    <PrivyWalletContext.Provider value={{
      address: null, balance: null, mnemonic: null,
      isLocked: true, hasWallet: false, isLoading: false, signer: null,
      createWallet: async () => {
        throw new Error('PRIVY_NOT_AVAILABLE');
      },
      unlockWallet: noop,
      lockWallet: () => {},
      recoverWallet: noop,
      deleteWallet: noop,
      signMessage: async () => { throw new Error('PRIVY_NOT_AVAILABLE'); },
      privyAvailable: false,
    }}>
      {children}
    </PrivyWalletContext.Provider>
  );
};

// ─── Error boundary for hook crashes ─────────────────────────────────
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

// ─── Main exported provider ──────────────────────────────────────────
interface PrivyWalletProviderProps {
  children: React.ReactNode;
  privySdkReady?: boolean;
}

export const PrivyWalletProvider: React.FC<PrivyWalletProviderProps> = ({ children, privySdkReady = false }) => {
  if (!privySdkReady) {
    return <PrivyWalletProviderFallback>{children}</PrivyWalletProviderFallback>;
  }

  return (
    <PrivyHooksBoundary fallback={<PrivyWalletProviderFallback>{children}</PrivyWalletProviderFallback>}>
      <PrivyWalletProviderWithHooks>{children}</PrivyWalletProviderWithHooks>
    </PrivyHooksBoundary>
  );
};

export const usePrivyWallet = () => {
  const context = useContext(PrivyWalletContext);
  if (!context) {
    throw new Error('usePrivyWallet must be used within PrivyWalletProvider');
  }
  return context;
};

/** @deprecated Use usePrivyWallet() instead. */
export const useLocalWallet = usePrivyWallet;
