
import { useCallback } from 'react';
import { useWallet } from '@/contexts/WalletContext';
import { useCryptoPrices } from '@/services/crypto/priceHooks';
import { SystemMonitoring } from '@/services/crypto/lending/core/systemMonitoring';

interface UseConsolidatedLendingMonitoringProps {
  monitoringActive: boolean;
  setMonitoringActive: (active: boolean) => void;
}

export function useConsolidatedLendingMonitoring({
  monitoringActive,
  setMonitoringActive
}: UseConsolidatedLendingMonitoringProps) {
  const { assets, balance } = useWallet();
  const { prices } = useCryptoPrices();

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
  }, [assets, balance, prices, monitoringActive, setMonitoringActive]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (monitoringActive) {
      SystemMonitoring.stopMonitoring();
      setMonitoringActive(false);
      console.log("🛑 [CONSOLIDATED HOOK] System monitoring stopped");
    }
  }, [monitoringActive, setMonitoringActive]);

  return {
    startMonitoring,
    stopMonitoring
  };
}
