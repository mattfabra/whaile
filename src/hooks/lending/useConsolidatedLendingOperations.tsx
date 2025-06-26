
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { ConsolidatedLendingOperations } from '@/services/crypto/lending/core/consolidatedOperations';
import { useToast } from '@/hooks/use-toast';
import { ToastAction } from '@/components/ui/toast';

interface UseConsolidatedLendingOperationsProps {
  loading: boolean;
  setLoading: (loading: boolean) => void;
  setLastIntegrityReport: (report: any) => void;
  rollbackOperation: (rollbackId: string) => Promise<boolean>;
}

export function useConsolidatedLendingOperations({
  loading,
  setLoading,
  setLastIntegrityReport,
  rollbackOperation
}: UseConsolidatedLendingOperationsProps) {
  const { assets, balance } = useWallet();
  const { toast } = useToast();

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
              <ToastAction altText="Reverter alterações" onClick={() => rollbackOperation(result.rollbackId!)}>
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
  }, [assets, balance, toast, setLoading, setLastIntegrityReport, rollbackOperation]);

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
              <ToastAction altText="Reverter alterações" onClick={() => rollbackOperation(result.rollbackId!)}>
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
  }, [assets, balance, toast, setLoading, setLastIntegrityReport, rollbackOperation]);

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
              <ToastAction altText="Reverter alterações" onClick={() => rollbackOperation(result.rollbackId!)}>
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
  }, [assets, balance, toast, setLoading, rollbackOperation]);

  return {
    createLendingPosition,
    withdrawLending,
    repayBorrowing
  };
}
