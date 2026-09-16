
import { useCallback, useEffect } from 'react';
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { usePortfolioChartData } from "./usePortfolioChartData";

interface UsePortfolioRefreshProps {
  assets: any[];
  transactions: any[];
  portfolioValue: number;
  setRefreshTrigger: (fn: (prev: number) => number) => void;
}

export const usePortfolioRefresh = ({ 
  assets, 
  transactions, 
  portfolioValue, 
  setRefreshTrigger 
}: UsePortfolioRefreshProps) => {
  const { refreshPrices } = useCryptoPrices();
  const { refreshChartData } = usePortfolioChartData({
    assets,
    transactions,
    portfolioValue
  });

  // Enhanced refresh handler for a more comprehensive refresh
  const handleRefresh = useCallback(() => {
    console.log("=== Full portfolio refresh requested ===");
    
    // Clear cached chart data to force complete recalculation - SYNCHRONIZED KEYS
    localStorage.removeItem('portfolio_chart_data');
    localStorage.removeItem('portfolio_chart_timestamp');
    localStorage.removeItem('portfolio_transaction_digest');
    
    // First refresh the price data
    refreshPrices();
    
    // Then trigger chart data refresh
    refreshChartData();
    
    // Finally increment the refresh trigger to force portfolio value recalculation
    setRefreshTrigger(prev => prev + 1);
    
    // Broadcast an event that a manual portfolio refresh was requested
    const manualRefreshEvent = new CustomEvent('portfolio-value-refresh', {
      detail: { timestamp: Date.now() }
    });
    window.dispatchEvent(manualRefreshEvent);
  }, [refreshChartData, refreshPrices, setRefreshTrigger]);

  // Auto-refresh portfolio every 30 seconds
  useEffect(() => {
    const autoRefreshInterval = setInterval(() => {
      // Não recalcula com a aba em segundo plano: evita fila de trabalho
      // acumulada e travadas ao voltar para a tela.
      if (typeof document !== 'undefined' && document.hidden) return;
      refreshPrices();
      setRefreshTrigger(prev => prev + 1);
    }, 30000); // 30 seconds

    return () => clearInterval(autoRefreshInterval);
  }, [refreshPrices, setRefreshTrigger]);

  return { 
    handleRefresh, 
    refreshPrices,
    refreshChartData 
  };
};
