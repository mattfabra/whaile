
import { useState, useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { ConsolidatedLendingOperations } from '@/services/crypto/lending/core/consolidatedOperations';
import { useToast } from '@/components/ui/use-toast';

export function useConsolidatedLending() {
  const { assets, balance, lendingPositions, borrowingPositions } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [lastIntegrityReport, setLastIntegrityReport] = useState<any>(null);

  const createLendingPosition = useCallback(async (
    asset: string, 
    amount: number, 
    apy: number
  ): Promise<boolean> => {
    setLoading(true);
    
    try {
      console.log("🏦 [CONSOLIDATED HOOK] Creating lending position:", { asset, amount, apy });
      
      const result = ConsolidatedLendingOperations.createLendingPosition(
        asset, amount, apy, assets, balance
      );
      
      if (result.success) {
        toast({
          title: "Empréstimo criado com sucesso",
          description: result.message,
        });
        
        if (result.integrityReport) {
          setLastIntegrityReport(result.integrityReport);
        }
        
        return true;
      } else {
        toast({
          title: "Erro ao criar empréstimo",
          description: result.message,
          variant: "destructive",
        });
        
        if (result.integrityReport) {
          setLastIntegrityReport(result.integrityReport);
          console.warn("⚠️ [CONSOLIDATED HOOK] Integrity issues detected:", result.integrityReport);
        }
        
        return false;
      }
    } catch (error) {
      console.error("❌ [CONSOLIDATED HOOK] Unexpected error:", error);
      toast({
        title: "Erro inesperado",
        description: "Não foi possível processar a operação",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [assets, balance, toast]);

  const withdrawLending = useCallback(async (
    positionId: string, 
    amount: number
  ): Promise<boolean> => {
    setLoading(true);
    
    try {
      console.log("🏦 [CONSOLIDATED HOOK] Withdrawing lending:", { positionId, amount });
      
      const result = ConsolidatedLendingOperations.withdrawLending(
        positionId, amount, assets, balance
      );
      
      if (result.success) {
        toast({
          title: "Retirada realizada com sucesso",
          description: result.message,
        });
        
        if (result.integrityReport) {
          setLastIntegrityReport(result.integrityReport);
        }
        
        return true;
      } else {
        toast({
          title: "Erro na retirada",
          description: result.message,
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error("❌ [CONSOLIDATED HOOK] Unexpected error:", error);
      toast({
        title: "Erro inesperado",
        description: "Não foi possível processar a retirada",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [assets, balance, toast]);

  const repayBorrowing = useCallback(async (
    positionId: string, 
    amount: number
  ): Promise<boolean> => {
    setLoading(true);
    
    try {
      console.log("🏦 [CONSOLIDATED HOOK] Repaying borrowing:", { positionId, amount });
      
      const result = ConsolidatedLendingOperations.repayBorrowing(
        positionId, amount, assets, balance
      );
      
      if (result.success) {
        toast({
          title: "Pagamento realizado com sucesso",
          description: result.message,
        });
        return true;
      } else {
        toast({
          title: "Erro no pagamento",
          description: result.message,
          variant: "destructive",
        });
        return false;
      }
    } catch (error) {
      console.error("❌ [CONSOLIDATED HOOK] Unexpected error:", error);
      toast({
        title: "Erro inesperado",
        description: "Não foi possível processar o pagamento",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  }, [assets, balance, toast]);

  const performSystemCheck = useCallback(async (): Promise<any> => {
    console.log("🔍 [CONSOLIDATED HOOK] Performing system check...");
    
    const result = ConsolidatedLendingOperations.performSystemCheck(
      assets, balance, prices
    );
    
    setLastIntegrityReport(result.integrityReport);
    
    toast({
      title: result.success ? "Sistema íntegro" : "Problemas detectados",
      description: result.message,
      variant: result.success ? "default" : "destructive",
    });
    
    return result.integrityReport;
  }, [assets, balance, prices, toast]);

  const cleanupSystem = useCallback(async (): Promise<boolean> => {
    console.log("🧹 [CONSOLIDATED HOOK] Cleaning up system...");
    
    const result = ConsolidatedLendingOperations.cleanupSystem(assets, balance);
    
    toast({
      title: "Limpeza do sistema",
      description: result.message,
    });
    
    return result.success;
  }, [assets, balance, toast]);

  return {
    // Operations
    createLendingPosition,
    withdrawLending,
    repayBorrowing,
    
    // System maintenance
    performSystemCheck,
    cleanupSystem,
    
    // State
    loading,
    lastIntegrityReport,
    
    // Current positions (from wallet context)
    lendingPositions,
    borrowingPositions
  };
}
