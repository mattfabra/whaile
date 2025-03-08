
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
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${asset} para staking`,
        variant: "destructive",
      });
      return;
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
      title: "Staking Iniciado",
      description: `${amount} ${asset} colocados em staking a ${apy}% APY`,
    });
  };

  const withdrawStaking = (id: string, amount: number) => {
    const positionIndex = stakingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de staking não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = stakingPositions[positionIndex];
    
    if (position.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você tem apenas ${position.amount} ${position.asset} em staking nesta posição`,
        variant: "destructive",
      });
      return;
    }
    
    // Add asset back to wallet
    const assetIndex = assets.findIndex(a => a.symbol === position.asset);
    const newAssets = [...assets];
    
    if (assetIndex >= 0) {
      newAssets[assetIndex].amount += amount;
    } else {
      newAssets.push({
        symbol: position.asset,
        name: position.asset, // simplified
        amount,
        value: amount * 100 // simplified
      });
    }
    
    setAssets(newAssets);
    
    // Update or remove staking position
    const newPositions = [...stakingPositions];
    
    if (position.amount === amount) {
      // Withdraw all and collect rewards
      newPositions.splice(positionIndex, 1);
      
      // Add rewards to wallet
      if (position.rewards > 0) {
        const rewardAssetIndex = newAssets.findIndex(a => a.symbol === position.asset);
        if (rewardAssetIndex >= 0) {
          newAssets[rewardAssetIndex].amount += position.rewards;
        }
      }
    } else {
      // Partial withdrawal
      newPositions[positionIndex].amount -= amount;
    }
    
    setStakingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Staking Retirado",
      description: `${amount} ${position.asset} retirados do staking`,
    });
  };

  return {
    stakingPositions,
    setStakingPositions,
    createStakingPosition,
    withdrawStaking
  };
};
