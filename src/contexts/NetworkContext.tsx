import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { getNetworkService, NetworkConfig, SUPPORTED_NETWORKS } from '@/services/wallet/networkService';
import { ethers } from 'ethers';

interface NetworkContextType {
  currentNetwork: NetworkConfig;
  currentNetworkKey: string;
  provider: ethers.JsonRpcProvider;
  chainId: number;
  switchNetwork: (networkKey: string) => Promise<boolean>;
  allNetworks: NetworkConfig[];
  mainnets: NetworkConfig[];
  testnets: NetworkConfig[];
  isTestnet: boolean;
  isLoading: boolean;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

interface NetworkProviderProps {
  children: ReactNode;
}

export const NetworkProvider: React.FC<NetworkProviderProps> = ({ children }) => {
  const networkService = getNetworkService();
  const [currentNetworkKey, setCurrentNetworkKey] = useState<string>(
    networkService.getCurrentNetworkKey()
  );
  const [isLoading, setIsLoading] = useState(false);

  const currentNetwork = SUPPORTED_NETWORKS[currentNetworkKey];
  const provider = networkService.getProviderSync(currentNetworkKey);

  useEffect(() => {
    // Start health check
    networkService.startHealthCheck();

    // Listen for network changes
    const unsubscribe = networkService.onNetworkChange((newNetworkKey) => {
      console.log('🔄 [NETWORK CONTEXT] Network changed to:', newNetworkKey);
      setCurrentNetworkKey(newNetworkKey);
    });

    return () => {
      networkService.stopHealthCheck();
      unsubscribe();
    };
  }, []);

  const switchNetwork = async (networkKey: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const success = await networkService.switchNetwork(networkKey);
      if (success) {
        setCurrentNetworkKey(networkKey);
      }
      return success;
    } catch (error) {
      console.error('Failed to switch network:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const value: NetworkContextType = {
    currentNetwork,
    currentNetworkKey,
    provider,
    chainId: currentNetwork.chainId,
    switchNetwork,
    allNetworks: networkService.getAllNetworks(),
    mainnets: networkService.getMainnets(),
    testnets: networkService.getTestnets(),
    isTestnet: currentNetwork.isTestnet,
    isLoading
  };

  return (
    <NetworkContext.Provider value={value}>
      {children}
    </NetworkContext.Provider>
  );
};

export const useNetwork = (): NetworkContextType => {
  const context = useContext(NetworkContext);
  if (!context) {
    throw new Error('useNetwork must be used within NetworkProvider');
  }
  return context;
};
