
import { useState, useEffect } from 'react';
import { StakingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { useBlockchainStaking } from '@/components/staking/hooks/useBlockchainStaking';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { updateAllStakingRewards, formatStakingNumber } from '@/services/crypto/stakingYieldService';
import { errorManager } from '@/services/error/errorManager';

export const useStakingOperations = (
  initialStakingPositions: StakingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const { toast } = useToast();
  const { stakeTokens, withdrawTokens } = useBlockchainStaking();
  const { account, isConnected } = useWalletConnection();

  // MELHORADO: Update rewards with error handling
  useEffect(() => {
    const updateRewards = () => {
      try {
        if (stakingPositions.length > 0) {
          setStakingPositions(prev => updateAllStakingRewards(prev));
        }
      } catch (error) {
        errorManager.report('STAKING', 'MEDIUM', 'Failed to update staking rewards', { error });
      }
    };

    // Initial update
    updateRewards();
    
    // Set up interval - reduced to 1 minute for better UX
    const intervalId = setInterval(updateRewards, 60 * 1000);
    
    return () => clearInterval(intervalId);
  }, [stakingPositions.length]);

  const createStakingPosition = async (asset: string, amount: number, apy: number) => {
    const operationId = errorManager.report('STAKING', 'LOW', `Starting stake operation: ${amount} ${asset}`);
    
    try {
      // MELHORADO: Validação mais robusta
      const assetIndex = assets.findIndex(a => a.symbol.toUpperCase() === asset.toUpperCase());
      
      if (assetIndex < 0) {
        throw new Error(`Asset ${asset} not found in wallet`);
      }
      
      if (assets[assetIndex].amount < amount) {
        throw new Error(`Insufficient ${asset} balance. Available: ${formatStakingNumber(assets[assetIndex].amount)}, Required: ${formatStakingNumber(amount)}`);
      }

      if (amount <= 0) {
        throw new Error("Staking amount must be positive");
      }

      if (apy < 0 || apy > 100) {
        throw new Error("Invalid APY value");
      }
      
      // Call blockchain staking function if connected
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        try {
          blockchainSuccess = await stakeTokens(asset, amount);
        } catch (blockchainError) {
          errorManager.report('STAKING', 'HIGH', 'Blockchain staking failed', { blockchainError, asset, amount });
          throw new Error(`Blockchain staking failed: ${blockchainError}`);
        }
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to stake ${asset} on blockchain`);
      }
      
      // CORRIGIDO: Atualizar assets atomicamente
      const newAssets = [...assets];
      newAssets[assetIndex] = {
        ...newAssets[assetIndex],
        amount: newAssets[assetIndex].amount - amount
      };
      setAssets(newAssets);
      
      // Create staking position with robust ID generation
      const newPosition: StakingPosition = {
        id: `stake_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        asset: asset.toUpperCase(),
        amount,
        apy,
        startDate: new Date().toISOString(),
        rewards: 0
      };
      
      setStakingPositions(prev => [...prev, newPosition]);
      
      // MELHORADO: Trigger events with detailed data
      const portfolioEvent = new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'staking', 
          action: 'create', 
          timestamp: Date.now(),
          asset,
          amount
        }
      });
      window.dispatchEvent(portfolioEvent);
      
      const stakingEvent = new CustomEvent('staking-position-created', {
        detail: { 
          id: newPosition.id,
          asset: newPosition.asset,
          amount,
          apy,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(stakingEvent);
      
      toast({
        title: "Staking Successful",
        description: `${formatStakingNumber(amount)} ${asset} staked at ${apy}% APY`,
      });

      errorManager.resolve(operationId);
      console.log("✅ Staking position created successfully:", newPosition);
      
      return newPosition;
    } catch (error) {
      console.error("❌ Error in createStakingPosition:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      
      errorManager.report('STAKING', 'HIGH', `Staking failed: ${errorMessage}`, { asset, amount, apy });
      
      toast({
        title: "Staking Failed",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  const withdrawStaking = async (id: string, amount: number) => {
    const operationId = errorManager.report('STAKING', 'LOW', `Starting withdrawal: ${amount} from position ${id}`);
    
    try {
      // MELHORADO: Validação robusta de entrada
      const positionIndex = stakingPositions.findIndex(p => p.id === id);
      
      if (positionIndex < 0) {
        throw new Error("Staking position not found");
      }
      
      const position = stakingPositions[positionIndex];
      
      if (amount <= 0) {
        throw new Error("Withdrawal amount must be positive");
      }
      
      if (position.amount < amount) {
        throw new Error(`Insufficient staked amount. Available: ${formatStakingNumber(position.amount)}, Requested: ${formatStakingNumber(amount)}`);
      }
      
      // Call blockchain withdraw function if connected
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        try {
          blockchainSuccess = await withdrawTokens(position.asset, amount);
        } catch (blockchainError) {
          errorManager.report('STAKING', 'HIGH', 'Blockchain withdrawal failed', { blockchainError, id, amount });
          throw new Error(`Blockchain withdrawal failed: ${blockchainError}`);
        }
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to withdraw ${position.asset} from blockchain`);
      }
      
      // Calculate current rewards
      const updatedPosition = updateAllStakingRewards([position])[0];
      const currentRewards = updatedPosition.rewards || 0;
      
      // Calculate rewards proportionally
      const rewardsToReturn = amount >= position.amount ? currentRewards : 0;
      
      // CORRIGIDO: Atualizar assets atomicamente
      const assetIndex = assets.findIndex(a => a.symbol.toUpperCase() === position.asset.toUpperCase());
      const newAssets = [...assets];
      
      if (assetIndex >= 0) {
        newAssets[assetIndex] = {
          ...newAssets[assetIndex],
          amount: newAssets[assetIndex].amount + amount + rewardsToReturn
        };
      } else {
        // If asset doesn't exist, create it
        newAssets.push({
          symbol: position.asset,
          name: position.asset,
          amount: amount + rewardsToReturn,
          value: (amount + rewardsToReturn) * 100
        });
      }
      
      setAssets(newAssets);
      
      // Update or remove the staking position
      const newPositions = [...stakingPositions];
      
      if (amount >= position.amount) {
        // Full withdrawal - remove position
        newPositions.splice(positionIndex, 1);
      } else {
        // Partial withdrawal - update position
        newPositions[positionIndex] = {
          ...position,
          amount: position.amount - amount,
          rewards: 0 // Reset rewards after claiming
        };
      }
      
      setStakingPositions(newPositions);
      
      // MELHORADO: Trigger events with detailed data
      const portfolioEvent = new CustomEvent('portfolio-updated', {
        detail: { 
          source: 'staking', 
          action: 'withdraw', 
          timestamp: Date.now(),
          asset: position.asset,
          amount
        }
      });
      window.dispatchEvent(portfolioEvent);
      
      const stakingEvent = new CustomEvent('staking-position-withdrawn', {
        detail: { 
          id: position.id,
          asset: position.asset,
          amount,
          rewards: rewardsToReturn,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(stakingEvent);
      
      toast({
        title: "Withdrawal Successful",
        description: `${formatStakingNumber(amount)} ${position.asset} and ${formatStakingNumber(rewardsToReturn)} rewards returned to wallet`,
      });

      errorManager.resolve(operationId);
      console.log("✅ Staking withdrawal completed successfully");
      
      return true;
    } catch (error) {
      console.error("❌ Error in withdrawStaking:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
      
      errorManager.report('STAKING', 'HIGH', `Withdrawal failed: ${errorMessage}`, { id, amount });
      
      toast({
        title: "Withdrawal Failed",
        description: errorMessage,
        variant: "destructive",
      });
      throw error;
    }
  };

  return {
    stakingPositions,
    setStakingPositions,
    createStakingPosition,
    withdrawStaking
  };
};
