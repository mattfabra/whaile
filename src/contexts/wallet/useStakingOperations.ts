
import { useState } from 'react';
import { StakingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";

export const useStakingOperations = (
  initialStakingPositions: StakingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [stakingPositions, setStakingPositions] = useState<StakingPosition[]>(initialStakingPositions);
  const { toast } = useToast();

  const createStakingPosition = (asset: string, amount: number, apy: number) => {
    // Check if the user has enough of the asset
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      throw new Error(`Insufficient ${asset} balance for staking`);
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
  };

  const withdrawStaking = (id: string, amount: number) => {
    // Find the staking position
    const positionIndex = stakingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      throw new Error("Staking position not found");
    }
    
    const position = stakingPositions[positionIndex];
    
    if (position.amount < amount) {
      throw new Error(`You only have ${position.amount} ${position.asset} staked`);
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
  };

  return {
    stakingPositions,
    setStakingPositions,
    createStakingPosition,
    withdrawStaking
  };
};
