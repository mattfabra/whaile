import { useEffect, useState } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { realDexService } from '@/services/dex/realDexService';
import { priceService } from '@/services/dex/priceService';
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
      if (!isConnected) {
        setIsInitialized(false);
        setError('Wallet not connected');
        return;
      }

      try {
        setError(null);
        
        // Get provider from current network
        const provider = signer?.provider || new ethers.JsonRpcProvider(currentNetwork.rpcUrls[0]);
        
        // OFFICIAL Uniswap V2 and major DEX router addresses
        const networkAddresses: Record<number, { router: string; factory: string; dexName: string }> = {
          1: { // Ethereum Mainnet - Uniswap V2
            router: '0x7a250d5630B4cF539739dF2C5dAcb4c659F2488D',
            factory: '0x5C69bEe701ef814a2B6a3EDD4B1652CB9cc5aA6f',
            dexName: 'Uniswap V2'
          },
          11155111: { // Sepolia - Uniswap V2 (official testnet deployment)
            router: '0xC532a74256D3Db42D0Bf7a0400fEFDbad7694008',
            factory: '0x7E0987E5b3a30e3f2828572Bb659A548460a3003',
            dexName: 'Uniswap V2'
          },
          137: { // Polygon - QuickSwap (Uniswap V2 fork)
            router: '0xa5E0829CaCEd8fFDD4De3c43696c57F7D7A678ff',
            factory: '0x5757371414417b8C6CAad45bAeF941aBc7d3Ab32',
            dexName: 'QuickSwap'
          },
          56: { // BSC - PancakeSwap V2
            router: '0x10ED43C718714eb63d5aA57B78B54704E256024E',
            factory: '0xcA143Ce32Fe78f1f7019d7d551a6402fC5350c73',
            dexName: 'PancakeSwap V2'
          },
          97: { // BSC Testnet - PancakeSwap V2
            router: '0xD99D1c33F9fC3444f8101754aBC46c52416550D1',
            factory: '0x6725F303b657a9451d8BA641348b6761A6CC7a17',
            dexName: 'PancakeSwap V2 Testnet'
          }
        };

        const addresses = networkAddresses[currentNetwork.chainId];
        
        if (!addresses) {
          throw new Error(`No DEX support for ${currentNetwork.displayName} (chainId: ${currentNetwork.chainId})`);
        }

        // Initialize DEX service
        realDexService.initialize(provider, {
          routerAddress: addresses.router,
          factoryAddress: addresses.factory
        });

        // Verify router contract exists and is valid
        const verification = await realDexService.verifyRouterContract();
        if (!verification.exists) {
          throw new Error(verification.error || 'Router contract verification failed');
        }

        // Initialize price service with Chainlink oracle support
        priceService.initialize(provider);

        // Initialize Whaile contracts if signer is available
        if (signer) {
          try {
            const { whaileContractsService } = await import('@/services/contracts/whaileContracts');
            await whaileContractsService.initialize(provider, signer);
            console.log('✅ Whaile contracts initialized with signer');
          } catch (whaileErr) {
            console.warn('Whaile contracts not available:', whaileErr);
            // Continue even if Whaile contracts fail - DEX can still work with Uniswap
          }
        }

        setIsInitialized(true);
        console.log(`✅ Real DEX initialized: ${addresses.dexName} on ${currentNetwork.displayName}`);
        console.log(`✅ Price oracles initialized (Chainlink + CoinGecko fallback)`);
      } catch (err: any) {
        console.error('Failed to initialize DEX:', err);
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
