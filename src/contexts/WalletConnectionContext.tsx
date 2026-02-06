
import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useToast } from "@/hooks/use-toast";

interface WalletConnectionContextType {
  account: string | null;
  chainId: number | null;
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  isConnecting: boolean;
  isConnected: boolean;
  connect: (isAutoConnect?: boolean) => Promise<void>;
  disconnect: () => void;
}

const WalletConnectionContext = createContext<WalletConnectionContextType | undefined>(undefined);

interface WalletConnectionProviderProps {
  children: React.ReactNode | ((account: string | null, signer: ethers.JsonRpcSigner | null, isConnected: boolean, chainId: number | null) => React.ReactNode);
}

export const WalletConnectionProvider: React.FC<WalletConnectionProviderProps> = ({ children }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [manualDisconnect, setManualDisconnect] = useState(false); // Novo estado para controlar desconexão manual
  const { toast } = useToast();

  // Check if window.ethereum is available
  const isMetaMaskAvailable = typeof window !== 'undefined' && window.ethereum !== undefined;

  const connect = async (isAutoConnect: boolean = false) => {
    if (!isMetaMaskAvailable) {
      if (!isAutoConnect) {
        toast({
          title: "MetaMask não encontrado",
          description: "Por favor instale a extensão MetaMask para seu navegador.",
          variant: "destructive",
        });
      }
      return;
    }

    try {
      setIsConnecting(true);

      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      setProvider(browserProvider);

      const accounts = await browserProvider.send("eth_requestAccounts", []);
      
      if (!accounts || accounts.length === 0) {
        throw new Error("No accounts returned");
      }
      
      const network = await browserProvider.getNetwork();
      const walletSigner = await browserProvider.getSigner();
      
      setAccount(accounts[0]);
      setChainId(Number(network.chainId));
      setSigner(walletSigner);
      setIsConnected(true);
      setManualDisconnect(false);

      if (!isAutoConnect) {
        toast({
          title: "Carteira conectada",
          description: `Conectado à ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`,
        });
      }
    } catch (error: any) {
      console.error("Erro ao conectar carteira:", error);
      
      // Reset state on error
      setAccount(null);
      setChainId(null);
      setProvider(null);
      setSigner(null);
      setIsConnected(false);
      
      // Don't show toast for auto-connect failures
      if (isAutoConnect) {
        console.log("Auto-connect failed silently");
        return;
      }
      
      // Handle specific error codes
      const errorCode = error?.code || error?.error?.code;
      const errorMessage = error?.message || "";
      
      if (errorCode === 4001 || errorMessage.includes("User rejected") || errorMessage.includes("user rejected")) {
        // User rejected the request
        toast({
          title: "Conexão cancelada",
          description: "Você rejeitou a solicitação de conexão.",
          variant: "default",
        });
      } else if (errorCode === -32002 || errorMessage.includes("pending")) {
        // Request already pending
        toast({
          title: "Solicitação pendente",
          description: "Verifique sua carteira MetaMask para aprovar a conexão.",
          variant: "default",
        });
      } else if (errorMessage.includes("Failed to connect")) {
        // Generic connection failure
        toast({
          title: "Falha na conexão",
          description: "Verifique se o MetaMask está desbloqueado e tente novamente.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erro ao conectar",
          description: "Não foi possível conectar à sua carteira. Tente novamente.",
          variant: "destructive",
        });
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setAccount(null);
    setChainId(null);
    setProvider(null);
    setSigner(null);
    setIsConnected(false);
    setManualDisconnect(true); // Marcando que houve uma desconexão manual
    localStorage.removeItem('walletConnected'); // Removendo do localStorage
    toast({
      title: "Carteira desconectada",
      description: "Sua carteira foi desconectada com sucesso.",
    });
  };

  useEffect(() => {
    // Check if previously connected and if não foi uma desconexão manual
    const attemptAutoConnect = async () => {
      if (isMetaMaskAvailable && localStorage.getItem('walletConnected') === 'true' && !manualDisconnect) {
        try {
          // Use silent auto-connect to avoid error toasts on page load
          await connect(true);
        } catch (error) {
          // Silently fail on auto-connect - remove stored connection state
          console.log("Auto-connect failed silently, clearing stored state");
          localStorage.removeItem('walletConnected');
        }
      }
    };

    attemptAutoConnect();

    // Setup event listeners for account and chain changes
    if (isMetaMaskAvailable && window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnect();
        } else if (accounts[0] !== account) {
          setAccount(accounts[0]);
          toast({
            title: "Conta alterada",
            description: `Conectado à ${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`,
          });
        }
      };

      const handleChainChanged = (chainIdHex: string) => {
        setChainId(Number(chainIdHex));
        // Reload the page as recommended by MetaMask
        window.location.reload();
      };

      try {
        window.ethereum.on('accountsChanged', handleAccountsChanged);
        window.ethereum.on('chainChanged', handleChainChanged);
      } catch (error) {
        console.warn("Failed to setup MetaMask event listeners:", error);
      }

      return () => {
        try {
          window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
          window.ethereum?.removeListener('chainChanged', handleChainChanged);
        } catch (error) {
          console.warn("Failed to remove MetaMask event listeners:", error);
        }
      };
    }
  }, [account, isMetaMaskAvailable, manualDisconnect]);

  // Save connection state
  useEffect(() => {
    if (isConnected && !manualDisconnect) {
      localStorage.setItem('walletConnected', 'true');
    } else {
      localStorage.removeItem('walletConnected');
    }
  }, [isConnected, manualDisconnect]);

  const value = {
    account,
    chainId,
    provider,
    signer,
    isConnecting,
    isConnected,
    connect,
    disconnect
  };

  return (
    <WalletConnectionContext.Provider value={value}>
      {typeof children === 'function' 
        ? children(account, signer, isConnected, chainId)
        : children
      }
    </WalletConnectionContext.Provider>
  );
};

export const useWalletConnection = () => {
  const context = useContext(WalletConnectionContext);
  if (context === undefined) {
    throw new Error('useWalletConnection must be used within a WalletConnectionProvider');
  }
  return context;
};
