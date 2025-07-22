
import { useEffect } from 'react';

interface UsePortfolioEventsProps {
  handleRefresh: () => void;
  refreshChartData: () => void;
  refreshPrices: () => void;
  setRefreshTrigger: (fn: (prev: number) => number) => void;
}

export const usePortfolioEvents = ({
  handleRefresh,
  refreshChartData,
  refreshPrices,
  setRefreshTrigger
}: UsePortfolioEventsProps) => {
  // Enhanced portfolio update listener
  useEffect(() => {
    const handlePortfolioUpdated = (event: Event) => {
      console.log("Portfolio update event received in PortfolioSummary component");
      
      // If this is a swap operation, do a more thorough refresh
      if (event instanceof CustomEvent && 
          (event.detail?.source === 'swap-operation-complete' || 
           event.detail?.source === 'swap-operation')) {
        console.log("Swap operation detected in PortfolioSummary, performing thorough refresh");
        
        // Clear chart cache for swap operations - SYNCHRONIZED KEYS
        localStorage.removeItem('portfolio_chart_data');
        localStorage.removeItem('portfolio_chart_timestamp');
        localStorage.removeItem('portfolio_transaction_digest');
        
        // Immediate refresh
        refreshPrices();
        refreshChartData();
        setRefreshTrigger(prev => prev + 1);
        
        // Then do another refresh after a delay
        setTimeout(() => {
          console.log("Delayed refresh in PortfolioSummary after swap");
          refreshPrices();
          setRefreshTrigger(prev => prev + 1);
          
          // Final refresh with longer delay
          setTimeout(() => {
            console.log("Final refresh in PortfolioSummary after swap");
            refreshChartData();
            setRefreshTrigger(prev => prev + 2);
          }, 300);
        }, 100);
      } else {
        // Standard refresh for other operations
        handleRefresh();
      }
    };

    // ENHANCED: Listen to both portfolio-updated and swap-transaction events
    const handleSwapTransaction = (event: Event) => {
      console.log("Swap transaction event received, forcing chart update");
      
      // Clear chart cache immediately
      localStorage.removeItem('portfolio_chart_data');
      localStorage.removeItem('portfolio_chart_timestamp');
      localStorage.removeItem('portfolio_transaction_digest');
      
      // Force immediate chart refresh
      refreshChartData();
      setRefreshTrigger(prev => prev + 1);
    };
    
    window.addEventListener('portfolio-updated', handlePortfolioUpdated);
    window.addEventListener('swap-transaction', handleSwapTransaction);
    
    return () => {
      window.removeEventListener('portfolio-updated', handlePortfolioUpdated);
      window.removeEventListener('swap-transaction', handleSwapTransaction);
    };
  }, [handleRefresh, refreshChartData, refreshPrices, setRefreshTrigger]);
};
