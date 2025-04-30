import { useState, useEffect } from 'react';
import { StakingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { useBlockchainStaking } from '@/components/staking/hooks/useBlockchainStaking';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';
import { updateAllStakingRewards, formatStakingNumber } from '@/services/crypto/stakingYieldService';

export const useStakingOperations = (
  initialStakingPositions: StakingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const { toast } = useToast();
  const { stakeTokens, withdrawTokens } = useBlockchainStaking();
  const { account, isConnected } = useWalletConnection();

  // Update rewards periodically
  useEffect(() => {
    // Initial update
    if (stakingPositions.length > 0) {
      setStakingPositions(updateAllStakingRewards(stakingPositions));
    }
    
    // Set up interval to update rewards (every minute instead of 5 minutes for more responsive updates)
    const intervalId = setInterval(() => {
      if (stakingPositions.length > 0) {
        setStakingPositions(prev => updateAllStakingRewards(prev));
      }
    }, 60 * 1000); // 1 minute
    
    return () => clearInterval(intervalId);
  }, [stakingPositions.length]);

  const createStakingPosition = async (asset: string, amount: number, apy: number) => {
    // Check if the user has enough of the asset
    const assetIndex = assets.findIndex(a => a.symbol.toUpperCase() === asset.toUpperCase());
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      throw new Error(`Insufficient ${asset} balance for staking`);
    }
    
    try {
      // Call blockchain staking function if connected
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        blockchainSuccess = await stakeTokens(asset, amount);
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to stake ${asset} on blockchain`);
      }
      
      // Reduce asset amount immediately
      const newAssets = [...assets];
      newAssets[assetIndex].amount -= amount;
      setAssets(newAssets);
      
      // Create staking position with unique ID using timestamp
      const newPosition: StakingPosition = {
        id: Date.now().toString(),
        asset,
        amount,
        apy,
        startDate: new Date().toISOString(),
        rewards: 0
      };
      
      setStakingPositions(prev => [...prev, newPosition]);
      
      // Trigger portfolio update event for real-time UI updates
      const event = new CustomEvent('portfolio-updated', {
        detail: { source: 'staking', action: 'create', timestamp: Date.now() }
      });
      window.dispatchEvent(event);
      
      // Also dispatch staking-specific event for UI updates
      const stakingEvent = new CustomEvent('staking-position-created', {
        detail: { 
          id: newPosition.id,
          asset,
          amount,
          apy,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(stakingEvent);
      
      toast({
        title: "Staking Successful",
        description: `${amount} ${asset} staked at ${apy}% APY`,
      });
      
      return newPosition;
    } catch (error) {
      console.error("Error in createStakingPosition:", error);
      toast({
        title: "Staking Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive",
      });
      throw error;
    }
  };

  const withdrawStaking = async (id: string, amount: number) => {
    try {
      // Find the staking position
      const positionIndex = stakingPositions.findIndex(p => p.id === id);
      
      if (positionIndex < 0) {
        throw new Error("Posição de staking não encontrada");
      }
      
      const position = stakingPositions[positionIndex];
      
      if (position.amount < amount) {
        throw new Error(`Você tem apenas ${formatStakingNumber(position.amount)} ${position.asset} em staking`);
      }
      
      // Call blockchain withdraw function if connected
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        blockchainSuccess = await withdrawTokens(position.asset, amount);
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to withdraw ${position.asset} from blockchain`);
      }
      
      // Update the position to get the latest rewards calculation
      const updatedPosition = updateAllStakingRewards([position])[0];
      const currentRewards = updatedPosition.rewards || 0;
      
      // Return the staked asset to the wallet immediately
      const assetIndex = assets.findIndex(a => a.symbol.toUpperCase() === position.asset.toUpperCase());
      const newAssets = [...assets];
      
      // Calculate rewards based on proportion withdrawn
      const rewardsToReturn = amount >= position.amount 
        ? currentRewards // Full withdrawal gets all rewards
        : 0;             // Partial withdrawal gets no rewards
      
      if (assetIndex >= 0) {
        // Add staked amount + rewards
        newAssets[assetIndex].amount += amount + rewardsToReturn;
      } else {
        // If the user doesn't have this asset anymore, create it
        newAssets.push({
          symbol: position.asset,
          name: position.asset, // Simplified, ideally would use actual name
          amount: amount + rewardsToReturn,
          value: (amount + rewardsToReturn) * 100 // Simplified price calculation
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
      
      // Trigger portfolio update event for real-time UI updates
      const event = new CustomEvent('portfolio-updated', {
        detail: { source: 'staking', action: 'withdraw', timestamp: Date.now() }
      });
      window.dispatchEvent(event);
      
      // Trigger staking position withdrawn event
      const stakingEvent = new CustomEvent('staking-position-withdrawn', {
        detail: { 
          id: position.id,
          asset: position.asset,
          amount,
          timestamp: Date.now()
        }
      });
      window.dispatchEvent(stakingEvent);
      
      toast({
        title: "Saque Bem-sucedido",
        description: `${formatStakingNumber(amount)} ${position.asset} e ${formatStakingNumber(rewardsToReturn)} em ganhos foram devolvidos à sua carteira`,
      });
      
      return true;
    } catch (error) {
      console.error("Error in withdrawStaking:", error);
      toast({
        title: "Falha no Saque",
        description: error instanceof Error ? error.message : "Ocorreu um erro desconhecido",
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
