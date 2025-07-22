
import { useWallet } from "@/contexts/WalletContext";
import { PortfolioValueHeader } from "./PortfolioValueHeader";
import { useTransactionHistory } from "@/components/trading/TransactionHistory";
import { usePortfolioCalculations } from "./hooks/usePortfolioCalculations";
import { useRealPortfolioHistory } from "./hooks/useRealPortfolioHistory";
import { usePortfolioDataValidator } from "./hooks/usePortfolioDataValidator";
import { usePortfolioRefresh } from "./hooks/usePortfolioRefresh";
import { usePortfolioEvents } from "./hooks/usePortfolioEvents";
import { formatBrazilianCurrency } from "./utils/portfolioFormatters";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { PortfolioLineChartElegant } from "./PortfolioLineChartElegant";
import { useEffect, useState } from "react";

export const PortfolioSummary = () => {
  const { assets, stakingPositions, lendingPositions } = useWallet();
  const { transactions } = useTransactionHistory();
  const { prices } = useCryptoPrices();
  const [forceRenderKey, setForceRenderKey] = useState(0);
  
  // MEGA LIMPEZA DE CACHE ao carregar o componente
  useEffect(() => {
    console.log("🧹🧹🧹 MEGA LIMPEZA DE CACHE DO PORTFOLIO...");
    
    // Limpar TODOS os caches relacionados
    const keysToRemove = [
      'portfolio_chart_data',
      'portfolio_chart_timestamp', 
      'portfolio_transaction_digest',
      'portfolio_area_chart_cache',
      'portfolio_old_chart_data',
      'recharts_cache'
    ];
    
    keysToRemove.forEach(key => {
      if (localStorage.getItem(key)) {
        localStorage.removeItem(key);
        console.log(`🗑️ Cache removido: ${key}`);
      }
    });

    // Force re-render após limpeza
    setTimeout(() => {
      setForceRenderKey(prev => prev + 1);
      console.log("🔄 Force re-render aplicado!");
    }, 100);
  }, []);

  // Log SUPER EVIDENTE do componente principal
  console.log("🏠🏠🏠 PORTFOLIO SUMMARY RENDERIZADO - USANDO LINE CHART ELEGANTE! 🏠🏠🏠", {
    timestamp: new Date().toISOString(),
    forceRenderKey,
    componentType: "PortfolioSummary",
    chartComponent: "PortfolioLineChartElegant"
  });

  // Use the extracted calculation hook
  const {
    portfolioValue,
    availableValue,
    portfolioChange,
    setRefreshTrigger
  } = usePortfolioCalculations();

  // Validate portfolio data integrity
  usePortfolioDataValidator({
    assets,
    portfolioValue,
    stakingPositions,
    lendingPositions,
    prices
  });

  // Use the real portfolio history hook
  const { 
    chartData, 
    isLoading: isLoadingChart, 
    refreshChart,
    hasTransactions,
    firstTransactionDate
  } = useRealPortfolioHistory({
    portfolioValue,
    assets,
    transactions
  });

  // Use the extracted refresh hook
  const { handleRefresh } = usePortfolioRefresh({
    assets,
    transactions,
    portfolioValue,
    setRefreshTrigger
  });

  // Enhanced refresh that includes chart refresh
  const handleFullRefresh = () => {
    console.log("🔄🔄🔄 FULL PORTFOLIO REFRESH TRIGGERED!");
    handleRefresh();
    refreshChart();
    setForceRenderKey(prev => prev + 1);
  };

  // Use the extracted events hook
  usePortfolioEvents({
    handleRefresh: handleFullRefresh,
    refreshChartData: refreshChart,
    refreshPrices: () => {}, // Will be handled by refresh hook
    setRefreshTrigger
  });

  // Format the portfolio values to Brazilian number format
  const formattedPortfolioValue = formatBrazilianCurrency(portfolioValue);
  const formattedAvailableValue = formatBrazilianCurrency(availableValue);
  const lockedValue = portfolioValue - availableValue;

  console.log("📊📊📊 PORTFOLIO SUMMARY RENDER - CONFIRMANDO LINE CHART:", {
    portfolioValue,
    chartDataPoints: chartData.length,
    isLoadingChart,
    hasTransactions,
    firstTransactionDate,
    forceRenderKey,
    chartComponent: "PortfolioLineChartElegant (LINE, NÃO AREA!)"
  });

  return (
    <div key={`portfolio-summary-${forceRenderKey}`}>
      <PortfolioValueHeader
        portfolioValue={portfolioValue}
        portfolioChange={portfolioChange}
        onRefresh={handleFullRefresh}
        isLoading={isLoadingChart}
        formattedPortfolioValue={formattedPortfolioValue}
        availableValue={availableValue}
        formattedAvailableValue={formattedAvailableValue}
        lockedValue={lockedValue}
      />
      
      {/* CONTAINER DO GRÁFICO COM INDICADORES VISUAIS */}
      <div className="h-[200px] w-full mt-4 rounded-lg overflow-hidden border-2 border-primary/30 bg-gradient-to-br from-background to-muted/20 relative">
        {/* Header do gráfico com confirmação */}
        <div className="absolute top-1 left-1 z-30 bg-primary text-primary-foreground text-xs px-2 py-1 rounded">
          📈 LINE CHART ATIVO
        </div>
        
        <PortfolioLineChartElegant 
          key={`line-chart-${forceRenderKey}-${chartData.length}`}
          data={chartData} 
          isLoading={isLoadingChart}
          hasTransactions={hasTransactions}
        />
      </div>

      {/* Debug info SUPER visível em development */}
      {process.env.NODE_ENV === 'development' && (
        <div className="mt-2 p-3 bg-primary/10 rounded-lg border border-primary/20">
          <div className="text-sm font-bold text-primary mb-1">
            🔧 DEBUG INFO - LINE CHART ELEGANTE
          </div>
          <div className="text-xs text-muted-foreground space-y-1">
            <div>📊 Pontos de dados: {chartData.length}</div>
            <div>💰 Valor do portfolio: R$ {portfolioValue.toFixed(2)}</div>
            <div>🔄 Render key: {forceRenderKey}</div>
            <div>⏰ Última atualização: {new Date().toLocaleTimeString()}</div>
            <div className="font-bold text-green-600">✅ Usando PortfolioLineChartElegant (LINE CHART)</div>
          </div>
        </div>
      )}
    </div>
  );
};
