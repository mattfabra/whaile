
import { useState, useEffect } from 'react';
import { LendingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { saveLendingPositions } from "@/services/crypto/lendingService";

export const useLendingOperations = (
  initialLendingPositions: LendingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [lendingPositions, setLendingPositions] = useState<LendingPosition[]>(initialLendingPositions);
  const { toast } = useToast();

  // Save lending positions whenever they change
  useEffect(() => {
    saveLendingPositions(lendingPositions);
  }, [lendingPositions]);

  const createLendingPosition = (asset: string, amount: number, apy: number) => {
    const assetIndex = assets.findIndex(a => a.symbol === asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${asset} para emprestar`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce asset amount
    const newAssets = [...assets];
    newAssets[assetIndex].amount -= amount;
    setAssets(newAssets);
    
    // Create lending position
    const newPosition: LendingPosition = {
      id: Date.now().toString(),
      asset,
      amount,
      apy,
      startDate: new Date().toISOString(),
      interest: 0
    };
    
    setLendingPositions(prev => [...prev, newPosition]);
    
    toast({
      title: "Empréstimo Iniciado",
      description: `${amount} ${asset} emprestados a ${apy}% APY`,
    });
  };

  const withdrawLending = (id: string, amount: number) => {
    const positionIndex = lendingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de empréstimo não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = lendingPositions[positionIndex];
    
    if (position.amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você tem apenas ${position.amount} ${position.asset} emprestados nesta posição`,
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
        value: amount // simplified for stablecoins
      });
    }
    
    setAssets(newAssets);
    
    // Update or remove lending position
    const newPositions = [...lendingPositions];
    
    if (position.amount === amount) {
      // Withdraw all and collect interest
      newPositions.splice(positionIndex, 1);
      
      // Add interest to wallet
      if (position.interest > 0) {
        const interestAssetIndex = newAssets.findIndex(a => a.symbol === position.asset);
        if (interestAssetIndex >= 0) {
          newAssets[interestAssetIndex].amount += position.interest;
        }
      }
    } else {
      // Partial withdrawal
      newPositions[positionIndex].amount -= amount;
    }
    
    setLendingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Retirado",
      description: `${amount} ${position.asset} retirados do empréstimo`,
    });
  };

  return {
    lendingPositions,
    setLendingPositions,
    createLendingPosition,
    withdrawLending
  };
};
