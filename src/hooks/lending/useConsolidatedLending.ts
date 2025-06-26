

import { useState, useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { ConsolidatedLendingOperations } from '@/services/crypto/lending/core/consolidatedOperations';
import { SystemMonitoring } from '@/services/crypto/lending/core/systemMonitoring';
import { OperationRollback } from '@/services/crypto/lending/core/operationRollback';
import { useToast } from '@/components/ui/use-toast';
import { ToastAction } from '@/components/ui/toast';

export function useConsolidatedLending() {
  const { assets, balance, lendingPositions, borrowingPositions, setAssets } = useWallet();
  const { prices } = useCryptoPrices();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [lastIntegrityReport, setLastIntegrityReport] = useState<any>(null);
  const [monitoringActive, setMonitoringActive] = useState(false);

  // Start automatic monitoring
  const startMonitoring = useCallback(() => {
    if (!monitoringActive) {
      SystemMonitoring.startMonitoring(
        () => assets,
        () => balance,
        () => prices
      );
      setMonitoringActive(true);
      console.log("🔍 [CONSOLIDATED HOOK] System monitoring started");
    }
  }, [assets, balance, prices, monitoringActive]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (monitoringActive) {
      SystemMonitoring.stopMonitoring();
      setMonitoringActive(false);
      console.log("🛑 [CONSOLIDATED HOOK] System monitoring stopped");
    }
  }, [monitoringActive]);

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
        
        // Offer rollback if available
        if (result.rollbackId) {
          toast({
            title: "Rollback disponível",
            description: "Clique aqui para reverter as alterações",
            action: (
              <ToastAction 
                altText="Reverter alterações" 
                onClick={() => rollbackOperation(result.rollbackId!)}
              >
                Reverter
              </ToastAction>
            ),
          });
        }
        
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
        
        // Offer rollback if available
        if (result.rollbackId) {
          toast({
            title: "Rollback disponível",
            description: "Clique aqui para reverter as alterações",
            action: (
              <ToastAction 
                altText="Reverter alterações" 
                onClick={() => rollbackOperation(result.rollbackId!)}
              >
                Reverter
              </ToastAction>
            ),
          });
        }
        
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
        
        // Offer rollback if available
        if (result.rollbackId) {
          toast({
            title: "Rollback disponível",
            description: "Clique aqui para reverter as alterações",
            action: (
              <ToastAction 
                altText="Reverter alterações" 
                onClick={() => rollbackOperation(result.rollbackId!)}
              >
                Reverter
              </ToastAction>
            ),
          });
        }
        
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
    // Operations
    createLendingPosition,
    withdrawLending,
    repayBorrowing,
    
    // System maintenance
    performSystemCheck,
    cleanupSystem,
    rollbackOperation,
    
    // Monitoring
    startMonitoring,
    stopMonitoring,
    monitoringActive,
    
    // State
    loading,
    lastIntegrityReport,
    
    // Statistics
    getRollbackStatistics,
    
    // Current positions (from wallet context)
    lendingPositions,
    borrowingPositions
  };
}

