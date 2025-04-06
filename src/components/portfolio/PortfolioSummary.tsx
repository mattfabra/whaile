
import { Card } from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  CartesianGrid,
  Tooltip,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { useWallet } from "@/contexts/WalletContext";
import { useCryptoPrices } from "@/services/crypto/priceHooks";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";
import { useChartDataWithCache } from "@/hooks/useChartDataWithCache";

// Componente personalizado para o conteúdo do tooltip
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card/95 backdrop-blur-sm border border-border/30 p-2 rounded-lg shadow-lg">
        <p className="text-xs flex items-center gap-1">
          <span className="text-muted-foreground">📅</span> {label} | <span className="text-muted-foreground">💰</span> ${Number(payload[0].value).toLocaleString('en-US', {maximumFractionDigits: 2})}
        </p>
      </div>
    );
  }

  return null;
};

export const PortfolioSummary = () => {
  const { assets, transactions } = useWallet();
  const { prices, refreshPrices } = useCryptoPrices();
  const [portfolioValue, setPortfolioValue] = useState(0);
  const [portfolioChange, setPortfolioChange] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMessage, setShowMessage] = useState(false);

  // Use nosso hook personalizado para dados do gráfico com 7 dias de dados
  const { 
    chartData, 
    isLoading: isLoadingChart, 
    refreshData: refreshChartData 
  } = useChartDataWithCache(assets, prices, transactions, false, 7); // Definido para 7 dias

  // Calcular o valor do portfólio com base nos preços atuais
  useEffect(() => {
    if (prices.length > 0) {
      const { currentValue, percentChange } = calculatePortfolioValue(assets, prices);
      setPortfolioValue(currentValue);
      setPortfolioChange(percentChange);
    }
  }, [prices, assets]);

  // Tratador de atualização manual
  const handleRefresh = () => {
    setIsRefreshing(true);
    refreshPrices();
    refreshChartData();
    
    // Mostrar mensagem de atualização
    setShowMessage(true);
    
    // Limpar estado após um delay para efeito visual
    setTimeout(() => {
      setIsRefreshing(false);
      
      // Ocultar mensagem após 3 segundos
      setTimeout(() => {
        setShowMessage(false);
      }, 3000);
    }, 800);
  };

  return (
    <Card className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">Portfolio Value</h2>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleRefresh}
          disabled={isRefreshing}
          className={`h-8 px-2 transition-all ${isRefreshing ? 'opacity-70' : ''}`}
        >
          <RefreshCw className={`h-4 w-4 mr-1 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span className="text-xs">{isRefreshing ? 'Updating...' : 'Refresh'}</span>
        </Button>
      </div>
      
      <div className="flex items-center mb-3">
        <p className="text-2xl font-bold text-primary">${portfolioValue.toLocaleString('en-US', {maximumFractionDigits: 2})}</p>
        <div className="flex items-center ml-3">
          {portfolioChange >= 0 ? (
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
          ) : (
            <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
          )}
          <p className={`text-sm ${portfolioChange >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {portfolioChange > 0 ? '+' : ''}{portfolioChange.toFixed(2)}% (24h)
          </p>
        </div>
      </div>

      <div className="h-[180px] w-full relative">
        {isLoadingChart ? (
          <div className="h-full w-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart 
              data={chartData} 
              margin={{ top: 10, right: 5, bottom: 20, left: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" opacity={0.1} vertical={false} />
              <XAxis 
                dataKey="name" 
                stroke="#888888"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: '#888888', opacity: 0.3 }}
                dy={10}
              />
              <YAxis hide />
              <Tooltip 
                content={<CustomTooltip />}
                cursor={{
                  stroke: '#666',
                  strokeWidth: 1,
                  strokeDasharray: '3 3',
                  opacity: 0.5
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#38BDF8"
                strokeWidth={2}
                dot={false}
                activeDot={{ 
                  r: 5, 
                  stroke: "#38BDF8", 
                  strokeWidth: 2, 
                  fill: "#38BDF8",
                  className: "drop-shadow-md"
                }}
                connectNulls={true}
                strokeLinecap="round"
                strokeLinejoin="round"
                animationDuration={800}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
        
        {showMessage && (
          <div className="absolute top-0 right-0 bg-green-100/80 dark:bg-green-900/30 text-xs text-green-700 dark:text-green-400 py-1 px-2 rounded animate-fade-in">
            Dados atualizados com sucesso
          </div>
        )}
      </div>
    </Card>
  );
};
