
import { useEffect, useState } from 'react';
import { BorrowingPosition, Asset } from '@/types/wallet';
import { CryptoPrice } from '@/services/crypto/types';
import { useToast } from "@/hooks/use-toast";
import { 
  calculateHealthFactor, 
  simulateLiquidation,
  getLoanToValue
} from '@/services/crypto/ltvService';
import {
  calculateLiquidationNeeded,
  isInFlashCrash,
  getLTVRiskLevel
} from '@/services/crypto/riskMitigationService';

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
    riskLevel: 'safe' | 'medium' | 'high';
  }[]>([]);
  const [previousPrices, setPreviousPrices] = useState<CryptoPrice[]>([]);
  const [inCooldownPeriod, setInCooldownPeriod] = useState(false);
  const { toast } = useToast();

  // Store previous prices for flash crash detection
  useEffect(() => {
    if (prices.length > 0) {
      setPreviousPrices(prices);
    }
  }, [prices]);

  // Monitor for flash crashes
  useEffect(() => {
    if (previousPrices.length === 0 || prices.length === 0) return;
    
    // Check if we're in a flash crash
    const flashCrashDetected = isInFlashCrash(prices, previousPrices);
    
    if (flashCrashDetected && !inCooldownPeriod) {
      setInCooldownPeriod(true);
      
      toast({
        title: "Período de Proteção Ativado",
        description: "Detectamos uma queda brusca no mercado. Liquidações estão pausadas por 10 minutos para proteger seus ativos.",
        variant: "destructive", // Changed from "warning" to "destructive" since "warning" is not a valid variant
      });
      
      // Set cooldown period for 10 minutes
      setTimeout(() => {
        setInCooldownPeriod(false);
        toast({
          title: "Período de Proteção Finalizado",
          description: "O mercado está sendo monitorado normalmente agora.",
        });
      }, 10 * 60 * 1000); // 10 minutes in milliseconds
    }
  }, [prices, previousPrices, inCooldownPeriod, toast]);

  // Monitor borrowing positions for potential liquidation
  useEffect(() => {
    if (!borrowingPositions.length || !prices.length) return;
    
    // Check all positions for health factors
    const warnings = borrowingPositions
      .map(position => {
        const healthFactor = calculateHealthFactor(position, prices);
        const ltv = getLoanToValue([position], prices);
        const riskLevel = getLTVRiskLevel(ltv);
        
        return {
          id: position.id,
          healthFactor,
          asset: position.asset,
          collateralAsset: position.collateral.asset,
          riskLevel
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
    // Skip if we're in cooldown period
    if (inCooldownPeriod) {
      toast({
        title: "Liquidação Pausada",
        description: "Estamos em um período de proteção devido a volatilidade do mercado. Liquidações estão temporariamente pausadas.",
        variant: "destructive", // Changed from "warning" to "destructive" since "warning" is not a valid variant
      });
      return;
    }
    
    const position = borrowingPositions.find(p => p.id === positionId);
    if (!position) return;
    
    const liquidationResult = calculateLiquidationNeeded(position, prices);
    
    if (liquidationResult.shouldLiquidate) {
      // Update borrowing position with reduced collateral
      const updatedPositions = borrowingPositions.map(p => {
        if (p.id === positionId) {
          return {
            ...p,
            collateral: {
              ...p.collateral,
              amount: p.collateral.amount - liquidationResult.liquidationAmount
            }
          };
        }
        return p;
      });
      
      setBorrowingPositions(updatedPositions);
      
      // If full liquidation, potentially remove position
      if (position.collateral.amount - liquidationResult.liquidationAmount <= 0) {
        setBorrowingPositions(
          updatedPositions.filter(p => p.id !== positionId)
        );
      }
      
      toast({
        title: "Liquidação Executada",
        description: `${liquidationResult.liquidationAmount.toFixed(6)} ${position.collateral.asset} foram liquidados para manter a saúde do empréstimo. Taxa de penalidade: ${liquidationResult.liquidationPenalty.toFixed(4)} USD.`,
        variant: "destructive",
      });
    }
  };

  return {
    liquidationWarnings,
    simulateForcedLiquidation,
    inCooldownPeriod
  };
};
