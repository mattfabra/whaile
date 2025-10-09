import { useEffect, useState } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { realDexService } from '@/services/dex/realDexService';
import { ethers } from 'ethers';

/**
 * Hook to manage real DEX integration
 * Initializes the DEX service with the current network provider
 */
export const useRealDex = () => {
  const { signer, isConnected } = useUnifiedWallet();
  const { currentNetwork } = useNetwork();
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeDex = async () => {
      try {
        if (!isConnected || !currentNetwork) {
          setIsInitialized(false);
          return;
        }

        // Get provider from signer or create a new one
        let provider: ethers.Provider;
        if (signer) {
          provider = signer.provider!;
        } else {
          provider = new ethers.JsonRpcProvider(currentNetwork.rpcUrls[0]);
        }

        // Uniswap V2 Router addresses for different networks
        const routerAddresses: Record<number, string> = {
          1: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D', // Ethereum Mainnet
          5: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D', // Goerli
          11155111: '0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E', // Sepolia (PancakeSwap)
          137: '0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff', // Polygon (QuickSwap)
          56: '0x10ED43C718714eb63d5aA57B78B54704E256024E', // BSC (PancakeSwap)
        };

        // Factory addresses
        const factoryAddresses: Record<number, string> = {
          1: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f', // Ethereum Mainnet
          5: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f', // Goerli
          11155111: '0x0BFbCF9fa4f9C56B0F40a671Ad40E0805A091865', // Sepolia
          137: '0x5757371414417b8C6CAad45bAeF941aBc7d3Ab32', // Polygon
          56: '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73', // BSC
        };

        const routerAddress = routerAddresses[currentNetwork.chainId];
        const factoryAddress = factoryAddresses[currentNetwork.chainId];

        if (!routerAddress || !factoryAddress) {
          throw new Error(`Uniswap not supported on chain ${currentNetwork.chainId}`);
        }

        // Initialize the DEX service
        realDexService.initialize(provider, {
          routerAddress,
          factoryAddress
        });

        setIsInitialized(true);
        setError(null);
      } catch (err: any) {
        console.error('Failed to initialize DEX service:', err);
        setError(err.message || 'Failed to initialize DEX');
        setIsInitialized(false);
      }
    };

    initializeDex();
  }, [isConnected, currentNetwork, signer]);

  return {
    isInitialized,
    error,
    dexService: realDexService
  };
};
