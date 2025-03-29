
import { useState, useEffect } from 'react';
import { BorrowingPosition, Asset } from '@/types/wallet';
import { useToast } from "@/hooks/use-toast";
import { saveBorrowingPositions } from "@/services/crypto/lendingService";

export const useBorrowingOperations = (
  initialBorrowingPositions: BorrowingPosition[],
  assets: Asset[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>
) => {
  const [borrowingPositions, setBorrowingPositions] = useState<BorrowingPosition[]>(initialBorrowingPositions);
  const { toast } = useToast();

  // Save borrowing positions whenever they change
  useEffect(() => {
    saveBorrowingPositions(borrowingPositions);
  }, [borrowingPositions]);

  const createBorrowingPosition = (asset: string, amount: number, apr: number, collateralAsset: string, collateralAmount: number) => {
    const collateralIndex = assets.findIndex(a => a.symbol === collateralAsset);
    
    if (collateralIndex < 0 || assets[collateralIndex].amount < collateralAmount) {
      toast({
        title: "Colateral Insuficiente",
        description: `Você não possui ${collateralAmount} ${collateralAsset} para usar como colateral`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce collateral asset
    const newAssets = [...assets];
    newAssets[collateralIndex].amount -= collateralAmount;
    setAssets(newAssets);
    
    // Create borrowing position
    const collateralValue = collateralAmount * (assets[collateralIndex].value / assets[collateralIndex].amount);
    const newPosition: BorrowingPosition = {
      id: Date.now().toString(),
      asset,
      amount,
      apr,
      startDate: new Date().toISOString(),
      interest: 0,
      collateral: {
        asset: collateralAsset,
        amount: collateralAmount,
        value: collateralValue
      }
    };
    
    setBorrowingPositions(prev => [...prev, newPosition]);
    
    // Add borrowed asset to wallet
    const existingBorrowedAssetIndex = newAssets.findIndex(a => a.symbol === asset);
    if (existingBorrowedAssetIndex >= 0) {
      newAssets[existingBorrowedAssetIndex].amount += amount;
    } else {
      newAssets.push({
        symbol: asset,
        name: asset, // simplified
        amount,
        value: amount // simplified, assuming stablecoins
      });
    }
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Obtido",
      description: `Obteve ${amount} ${asset} usando ${collateralAmount} ${collateralAsset} como colateral`,
    });
  };

  const repayBorrowing = (id: string, amount: number) => {
    const positionIndex = borrowingPositions.findIndex(p => p.id === id);
    
    if (positionIndex < 0) {
      toast({
        title: "Posição não encontrada",
        description: "Esta posição de empréstimo não existe",
        variant: "destructive",
      });
      return;
    }
    
    const position = borrowingPositions[positionIndex];
    
    // Check if user has enough of the asset to repay
    const assetIndex = assets.findIndex(a => a.symbol === position.asset);
    
    if (assetIndex < 0 || assets[assetIndex].amount < amount) {
      toast({
        title: "Saldo Insuficiente",
        description: `Você não possui ${amount} ${position.asset} para pagar o empréstimo`,
        variant: "destructive",
      });
      return;
    }
    
    if (position.amount < amount) {
      toast({
        title: "Valor Excessivo",
        description: `Você deve apenas ${position.amount} ${position.asset} neste empréstimo`,
        variant: "destructive",
      });
      return;
    }
    
    // Reduce asset amount
    const newAssets = [...assets];
    newAssets[assetIndex].amount -= amount;
    
    if (newAssets[assetIndex].amount === 0) {
      newAssets.splice(assetIndex, 1);
    }
    
    setAssets(newAssets);
    
    // Update or remove borrowing position
    const newPositions = [...borrowingPositions];
    
    if (position.amount === amount) {
      // Repay all and get collateral back
      newPositions.splice(positionIndex, 1);
      
      // Return collateral to wallet
      const collateralAssetIndex = newAssets.findIndex(a => a.symbol === position.collateral.asset);
      
      if (collateralAssetIndex >= 0) {
        newAssets[collateralAssetIndex].amount += position.collateral.amount;
      } else {
        newAssets.push({
          symbol: position.collateral.asset,
          name: position.collateral.asset, // simplified
          amount: position.collateral.amount,
          value: position.collateral.value
        });
      }
    } else {
      // Partial repayment
      newPositions[positionIndex].amount -= amount;
      
      // For simplicity, we don't return partial collateral here
    }
    
    setBorrowingPositions(newPositions);
    setAssets(newAssets);
    
    toast({
      title: "Empréstimo Pago",
      description: `${amount} ${position.asset} pagos do empréstimo`,
    });
  };

  return {
    borrowingPositions,
    setBorrowingPositions,
    createBorrowingPosition,
    repayBorrowing
  };
};
