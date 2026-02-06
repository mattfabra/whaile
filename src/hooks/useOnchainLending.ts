import { useState, useCallback, useEffect } from 'react';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useNetwork } from '@/contexts/NetworkContext';
import { CONTRACT_ADDRESSES } from '@/config/contractAddresses';
import { LendingPosition, BorrowingPosition } from '@/types/wallet';

export const useOnchainLending = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider, chainId } = useNetwork();

  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>([]);
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [contractDeployed, setContractDeployed] = useState(false);

  // Check if lending contract is deployed
  const checkContractStatus = useCallback(async () => {
    if (!provider || !chainId) return;

    try {
      const contracts = CONTRACT_ADDRESSES[chainId];
      // Lending contract address - not yet deployed
      const lendingAddress = contracts?.WhaileLending;
      
      if (lendingAddress && lendingAddress !== '') {
        const code = await provider.getCode(lendingAddress);
        setContractDeployed(code !== '0x');
      } else {
        setContractDeployed(false);
      }
    } catch (error) {
      console.error('Error checking lending contract:', error);
      setContractDeployed(false);
    }
  }, [provider, chainId]);

  // Load positions from contract (when deployed)
  const loadPositions = useCallback(async () => {
    if (!address || !provider || !contractDeployed) {
      setLendingPositions([]);
      setBorrowingPositions([]);
      return;
    }

    setIsLoading(true);
    try {
      // When contract is deployed, read positions here
      // For now, return empty arrays since contract isn't deployed
      setLendingPositions([]);
      setBorrowingPositions([]);
    } catch (error) {
      console.error('Error loading lending positions:', error);
    } finally {
      setIsLoading(false);
    }
  }, [address, provider, contractDeployed]);

  useEffect(() => {
    checkContractStatus();
  }, [checkContractStatus]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  return {
    lendingPositions,
    borrowingPositions,
    isLoading,
    contractDeployed,
    refreshPositions: loadPositions,
  };
};
