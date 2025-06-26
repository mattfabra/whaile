
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { ConsolidatedLendingOperations } from '@/services/crypto/lending/core/consolidatedOperations';
import { OperationRollback } from '@/services/crypto/lending/core/operationRollback';
import { useToast } from '@/hooks/use-toast';

interface UseConsolidatedLendingSystemProps {
  setLastIntegrityReport: (report: any) => void;
}

export function useConsolidatedLendingSystem({
  setLastIntegrityReport
}: UseConsolidatedLendingSystemProps) {
  const { assets, balance, setAssets } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();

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
  }, [assets, balance, prices, toast, setLastIntegrityReport]);

  const cleanupSystem = useCallback(async (): Promise<boolean> => {
    console.log("🧹 [CONSOLIDATED HOOK] Cleaning up system...");
    
    const result = ConsolidatedLendingOperations.cleanupSystem(assets, balance);
    
    toast({
      title: "Limpeza do sistema",
      description: result.message,
    });
    
    return result.success;
  }, [assets, balance, toast]);

  // Rollback operation
  const rollbackOperation = useCallback(async (rollbackId: string): Promise<boolean> => {
    console.log("🔄 [CONSOLIDATED HOOK] Rolling back operation:", rollbackId);
    
    const result = ConsolidatedLendingOperations.rollbackOperation(
      rollbackId, setAssets, () => {} // setBalance not available in context
    );
    
    toast({
      title: result.success ? "Rollback realizado" : "Erro no rollback",
      description: result.message,
      variant: result.success ? "default" : "destructive",
    });
    
    return result.success;
  }, [setAssets, toast]);

  // Get rollback statistics
  const getRollbackStatistics = useCallback(() => {
    return OperationRollback.getStatistics();
  }, []);

  return {
    performSystemCheck,
    cleanupSystem,
    rollbackOperation,
    getRollbackStatistics
  };
}
