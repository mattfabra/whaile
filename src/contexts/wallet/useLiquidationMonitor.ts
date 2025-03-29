
import { useEffect, useState } from 'react';
import { BorrowingPosition, Asset } from '@/types/wallet';
import { CryptoPrice } from '@/services/crypto/types';
import { useToast } from "@/hooks/use-toast";
import { 
  calculateHealthFactor, 
  simulateLiquidation 
} from '@/services/crypto/ltvService';

export const useLiquidationMonitor = (
  borrowingPositions: BorrowingPosition[],
  prices: CryptoPrice[],
  setAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  setBorrowingPositions: React.Dispatch<React.SetStateAction<BorrowingPosition[]>>
) => {
  const [liquidationWarnings, setLiquidationWarnings] = useState<{ 
    id: string; 
    healthFactor: number; 
    asset: string;
    collateralAsset: string;
  }[]>([]);
  const { toast } = useToast();

  // Monitor borrowing positions for potential liquidation
  useEffect(() => {
    if (!borrowingPositions.length || !prices.length) return;
    
    // Check all positions for health factors
    const warnings = borrowingPositions
      .map(position => {
        const healthFactor = calculateHealthFactor(position, prices);
        return {
          id: position.id,
          healthFactor,
          asset: position.asset,
          collateralAsset: position.collateral.asset
        };
      })
      .filter(warning => warning.healthFactor < 1.1); // Only keep positions with dangerous health factor
      
    setLiquidationWarnings(warnings);
    
    // Show toast for any positions at critical risk
    warnings.forEach(warning => {
      if (warning.healthFactor < 1.05) {
        toast({
          title: "Risco de Liquidação!",
          description: `Seu empréstimo de ${warning.asset} está com risco crítico de liquidação. Recomendamos adicionar mais colateral ou pagar parte do empréstimo.`,
          variant: "destructive",
        });
      }
    });
  }, [borrowingPositions, prices, toast]);

  // Simulate a liquidation for testing purposes
  const simulateForcedLiquidation = (positionId: string) => {
    const position = borrowingPositions.find(p => p.id === positionId);
    if (!position) return;
    
    const liquidationResult = simulateLiquidation(position, prices);
    
    if (liquidationResult.shouldLiquidate) {
      // Update borrowing position with reduced collateral
      const updatedPositions = borrowingPositions.map(p => {
        if (p.id === positionId) {
          return {
            ...p,
            collateral: {
              ...p.collateral,
              amount: liquidationResult.remainingCollateral
            }
          };
        }
        return p;
      });
      
      setBorrowingPositions(updatedPositions);
      
      // If full liquidation, potentially remove position
      if (liquidationResult.remainingCollateral <= 0) {
        setBorrowingPositions(
          updatedPositions.filter(p => p.id !== positionId)
        );
      }
      
      toast({
        title: "Liquidação Executada",
        description: `${liquidationResult.liquidationAmount.toFixed(6)} ${position.collateral.asset} foram liquidados para manter a saúde do empréstimo.`,
        variant: "destructive",
      });
    }
  };

  return {
    liquidationWarnings,
    simulateForcedLiquidation
  };
};
