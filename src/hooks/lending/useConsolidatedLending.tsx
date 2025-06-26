
import { useConsolidatedLendingState } from './useConsolidatedLendingState';
import { useConsolidatedLendingOperations } from './useConsolidatedLendingOperations';
import { useConsolidatedLendingSystem } from './useConsolidatedLendingSystem';
import { useConsolidatedLendingMonitoring } from './useConsolidatedLendingMonitoring';
import { useConsolidatedLendingCleanup } from './useConsolidatedLendingCleanup';
import { useEffect } from 'react';

export function useConsolidatedLending() {
  const state = useConsolidatedLendingState();
  
  const system = useConsolidatedLendingSystem({
    setLastIntegrityReport: state.setLastIntegrityReport
  });
  
  const operations = useConsolidatedLendingOperations({
    loading: state.loading,
    setLoading: state.setLoading,
    setLastIntegrityReport: state.setLastIntegrityReport,
    rollbackOperation: system.rollbackOperation
  });
  
  const monitoring = useConsolidatedLendingMonitoring({
    monitoringActive: state.monitoringActive,
    setMonitoringActive: state.setMonitoringActive
  });
  
  const cleanup = useConsolidatedLendingCleanup();

  // Auto-cleanup on mount to prevent system inconsistencies
  useEffect(() => {
    const performInitialCleanup = async () => {
      console.log("🔍 [CONSOLIDATED] Performing initial system check...");
      
      const healthCheck = await system.performSystemCheck();
      
      if (!healthCheck.healthy) {
        console.log("⚠️ [CONSOLIDATED] System inconsistencies detected, auto-cleaning...");
        await cleanup.cleanupOrphanedPositions();
      }
    };
    
    performInitialCleanup();
  }, []);

  return {
    // State
    loading: state.loading,
    lastIntegrityReport: state.lastIntegrityReport,
    monitoringActive: state.monitoringActive,
    
    // Operations
    createLendingPosition: operations.createLendingPosition,
    withdrawLending: operations.withdrawLending,
    repayBorrowing: operations.repayBorrowing,
    
    // System management
    performSystemCheck: system.performSystemCheck,
    cleanupSystem: system.cleanupSystem,
    rollbackOperation: system.rollbackOperation,
    getRollbackStatistics: system.getRollbackStatistics,
    
    // Monitoring
    startMonitoring: monitoring.startMonitoring,
    stopMonitoring: monitoring.stopMonitoring,
    
    // Cleanup
    cleanupOrphanedPositions: cleanup.cleanupOrphanedPositions,
    performFullSystemReset: cleanup.performFullSystemReset
  };
}
