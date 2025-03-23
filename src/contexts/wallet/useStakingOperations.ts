
import { useState } from 'react';
import { StakingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { useBlockchainStaking } from '@/components/staking/hooks/useBlockchainStaking';
import { useWalletConnection } from '@/contexts/WalletConnectionContext';

export const useStakingOperations = (
  initialStakingPositions: StakingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const { toast } = useToast();
  const { stakeTokens, withdrawTokens } = useBlockchainStaking();
  const { account, isConnected } = useWalletConnection();

  const createStakingPosition = async (asset: string, amount: number, apy: number) => {
    // Check if the user has enough of the asset
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      throw new Error(`Insufficient ${asset} balance for staking`);
    }
    
    try {
      // Call blockchain staking function
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        blockchainSuccess = await stakeTokens(asset, amount);
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to stake ${asset} on blockchain`);
      }
      
      // Reduce asset amount
      const newAssets = [...assets];
      newAssets[assetIndex].amount -= amount;
      setAssets(newAssets);
      
      // Create staking position
      const newPosition: StakingPosition = {
        id: Date.now().toString(),
        asset,
        amount,
        apy,
        startDate: new Date().toISOString(),
        rewards: 0
      };
      
      setStakingPositions(prev => [...prev, newPosition]);
      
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
        throw new Error("Staking position not found");
      }
      
      const position = stakingPositions[positionIndex];
      
      if (position.amount < amount) {
        throw new Error(`You only have ${position.amount} ${position.asset} staked`);
      }
      
      // Call blockchain withdraw function
      let blockchainSuccess = true;
      
      if (isConnected && account) {
        blockchainSuccess = await withdrawTokens(position.asset, amount);
      }
      
      if (!blockchainSuccess) {
        throw new Error(`Failed to withdraw ${position.asset} from blockchain`);
      }
      
      // Return the staked asset to the wallet
      const assetIndex = assets.findIndex(a => a.symbol === position.asset);
      const newAssets = [...assets];
      
      if (assetIndex >= 0) {
        // Add staked amount + rewards
        newAssets[assetIndex].amount += amount + position.rewards;
      } else {
        // If the user doesn't have this asset anymore, create it
        newAssets.push({
          symbol: position.asset,
          name: position.asset, // Simplified, ideally would use actual name
          amount: amount + position.rewards,
          value: (amount + position.rewards) * 100 // Simplified price calculation
        });
      }
      
      setAssets(newAssets);
      
      // Remove the staking position
      const newPositions = [...stakingPositions];
      newPositions.splice(positionIndex, 1);
      setStakingPositions(newPositions);
      
      toast({
        title: "Withdrawal Successful",
        description: `${amount} ${position.asset} and ${position.rewards.toFixed(6)} in rewards have been returned to your wallet`,
      });
    } catch (error) {
      console.error("Error in withdrawStaking:", error);
      toast({
        title: "Withdrawal Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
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
