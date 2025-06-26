
import { useState } from 'react';

export function useConsolidatedLendingState() {
  const [loading, setLoading] = useState(false);
  const [lastIntegrityReport, setLastIntegrityReport] = useState<any>(null);
  const [monitoringActive, setMonitoringActive] = useState(false);

  return {
    loading,
    setLoading,
    lastIntegrityReport,
    setLastIntegrityReport,
    monitoringActive,
    setMonitoringActive
  };
}
