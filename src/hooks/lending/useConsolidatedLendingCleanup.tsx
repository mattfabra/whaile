
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { ConsolidatedLendingOperations } from '@/services/crypto/lending/core/consolidatedOperations';
import { useToast } from '@/hooks/use-toast';
import { loadLendingPositions, saveLendingPositions, loadBorrowingPositions, saveBorrowingPositions } from '@/services/crypto/lending/storage';
import { SystemIntegrityChecker } from '@/services/crypto/lending/validation/systemIntegrity';

export function useConsolidatedLendingCleanup() {
  const { assets, setAssets, balance } = useWallet();
  const { toast } = useToast();

  const cleanupOrphanedPositions = useCallback(async (): Promise<boolean> => {
    console.log("🧹 [CLEANUP] Starting orphaned positions cleanup...");
    
    try {
      const lendingPositions = loadLendingPositions();
      const borrowingPositions = loadBorrowingPositions();
      
      // Find orphaned lending positions (positions without corresponding assets)
      const orphanedLending = lendingPositions.filter(pos => {
        const hasCorrespondingAsset = assets.some(asset => 
          asset.symbol.toUpperCase() === pos.asset.toUpperCase() && asset.amount > 0
        );
        return !hasCorrespondingAsset;
      });
      
      if (orphanedLending.length > 0) {
        console.log("🗑️ [CLEANUP] Removing orphaned lending positions:", orphanedLending.length);
        
        // Remove orphaned lending positions
        const cleanedLending = lendingPositions.filter(pos => 
          !orphanedLending.some(orphan => orphan.id === pos.id)
        );
        
        saveLendingPositions(cleanedLending);
        
        toast({
          title: "Limpeza realizada",
          description: `${orphanedLending.length} posições órfãs de empréstimo removidas`,
        });
      }
      
      // Fix negative asset balances
      const negativeAssets = assets.filter(asset => asset.amount < 0);
      
      if (negativeAssets.length > 0) {
        console.log("🔧 [CLEANUP] Fixing negative asset balances:", negativeAssets.length);
        
        setAssets(prev => prev.map(asset => 
          asset.amount < 0 ? { ...asset, amount: 0 } : asset
        ));
        
        toast({
          title: "Saldos corrigidos",
          description: `${negativeAssets.length} saldos negativos foram zerados`,
        });
      }
      
      // Trigger portfolio update
      window.dispatchEvent(new CustomEvent('portfolio-updated', {
        detail: { source: 'orphaned-positions-cleanup' }
      }));
      
      return true;
      
    } catch (error) {
      console.error("❌ [CLEANUP] Error during cleanup:", error);
      toast({
        title: "Erro na limpeza",
        description: "Não foi possível limpar o sistema",
        variant: "destructive",
      });
      return false;
    }
  }, [assets, setAssets, toast]);

  const performFullSystemReset = useCallback(async (): Promise<boolean> => {
    console.log("🔄 [RESET] Performing full system reset...");
    
    try {
      // Clean up orphaned positions first
      await cleanupOrphanedPositions();
      
      // Perform comprehensive system check and cleanup
      const result = ConsolidatedLendingOperations.cleanupSystem(assets, balance);
      
      if (result.success) {
        toast({
          title: "Sistema resetado",
          description: "Todas as inconsistências foram corrigidas",
        });
        
        // Trigger full portfolio reload
        window.dispatchEvent(new CustomEvent('portfolio-updated', {
          detail: { source: 'full-system-reset' }
        }));
        
        return true;
      } else {
        throw new Error("Falha no reset do sistema");
      }
      
    } catch (error) {
      console.error("❌ [RESET] Error during system reset:", error);
      toast({
        title: "Erro no reset",
        description: "Não foi possível resetar o sistema completamente",
        variant: "destructive",
      });
      return false;
    }
  }, [assets, balance, cleanupOrphanedPositions, toast]);

  return {
    cleanupOrphanedPositions,
    performFullSystemReset
  };
}
