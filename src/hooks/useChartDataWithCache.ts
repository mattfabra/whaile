
import { useState, useEffect, useCallback } from "react";
import { debounce } from "lodash";
import { Asset } from "@/types/wallet";
import { calculatePortfolioValue } from "@/services/crypto/portfolioService";

// Tempo de expiração do cache em milissegundos (10 minutos)
const CACHE_EXPIRY = 10 * 60 * 1000;

interface HistoricalDataPoint {
  name: string;
  timestamp: number;
  value: number;
}

interface ChartCache {
  data: HistoricalDataPoint[];
  timestamp: number;
}

// Criar um armazenamento para o cache de dados do gráfico
const chartCache: Record<string, ChartCache> = {
  portfolio: { data: [], timestamp: 0 },
};

export function useChartDataWithCache(
  assets: Asset[],
  prices: { symbol: string; price: number }[],
  transactions: any[],
  forceRefresh: boolean = false,
  days: number = 30 // Padrão para 30 dias se não especificado
) {
  const [chartData, setChartData] = useState<HistoricalDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // Função debounced para gerar dados do gráfico
  const debouncedGenerateData = useCallback(
    debounce(async (assets, prices, transactions, force, days) => {
      setIsLoading(true);
      
      try {
        // Verificar se temos um cache válido e não estamos forçando a atualização
        const cache = chartCache.portfolio;
        const now = Date.now();
        
        if (
          !force && 
          cache.data.length > 0 && 
          now - cache.timestamp < CACHE_EXPIRY
        ) {
          setChartData(cache.data);
          setLastUpdated(new Date(cache.timestamp));
          setIsLoading(false);
          return;
        }
        
        // Gerar dados históricos com base em transações e preços
        const dataPoints = await generateHistoricalData(assets, prices, transactions, days);
        
        // Atualizar o cache
        chartCache.portfolio = {
          data: dataPoints,
          timestamp: now,
        };
        
        // Atualizar estado
        setChartData(dataPoints);
        setLastUpdated(new Date());
      } catch (err) {
        console.error("Error generating chart data:", err);
        // Se erro, tentar usar cache ou retornar para array vazio
        if (chartCache.portfolio.data.length > 0) {
          setChartData(chartCache.portfolio.data);
        } else {
          setChartData([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 400), // 400ms debounce
    []
  );
  
  // Função para atualizar manualmente os dados
  const refreshData = useCallback(() => {
    debouncedGenerateData(assets, prices, transactions, true, days);
  }, [assets, prices, transactions, days, debouncedGenerateData]);
  
  // Gerar dados quando ativos ou transações mudam
  useEffect(() => {
    debouncedGenerateData(assets, prices, transactions, forceRefresh, days);
  }, [assets, transactions, forceRefresh, days, debouncedGenerateData]);
  
  return { chartData, isLoading, lastUpdated, refreshData };
}

// Função auxiliar para gerar dados históricos
async function generateHistoricalData(
  assets: Asset[], 
  prices: { symbol: string; price: number }[], 
  transactions: any[],
  days: number = 30
): Promise<HistoricalDataPoint[]> {
  // Se não há ativos, retornar array vazio
  if (assets.length === 0) {
    return [];
  }
  
  // Ordenar transações por data
  const sortedTransactions = [...transactions].sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
  
  // Gerar pontos de dados para o número especificado de dias
  const today = new Date();
  const dataPoints: HistoricalDataPoint[] = [];
  
  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(today.getDate() - i);
    const timestamp = date.getTime();
    
    // Calcular valor do portfólio neste ponto do tempo com base em transações
    let portfolioValueAtTime = calculatePortfolioValueAtTimestamp(
      assets,
      prices,
      sortedTransactions,
      timestamp
    );
    
    // Formatar data como dd/MM
    const formattedDate = `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
    
    dataPoints.push({
      name: formattedDate,
      timestamp,
      value: portfolioValueAtTime
    });
  }
  
  return dataPoints;
}

// Função auxiliar para calcular o valor do portfólio em um timestamp específico
function calculatePortfolioValueAtTimestamp(
  currentAssets: Asset[],
  currentPrices: { symbol: string; price: number }[],
  transactions: any[],
  timestamp: number
): number {
  // Filtrar transações que ocorreram antes ou no timestamp dado
  const relevantTransactions = transactions.filter(
    tx => new Date(tx.timestamp).getTime() <= timestamp
  );
  
  if (relevantTransactions.length === 0) {
    // Se não há transações antes deste timestamp, o valor do portfólio era 0
    return 0;
  }
  
  // Calcular o valor do portfólio com base em preços médios ponderados
  let portfolioValue = 0;
  const assetMap = new Map<string, { amount: number; weightedPrice: number }>();
  
  // Inicializar com ativos atuais (como ponto de partida)
  currentAssets.forEach(asset => {
    assetMap.set(asset.symbol, { 
      amount: asset.amount,
      weightedPrice: currentPrices.find(p => p.symbol === asset.symbol)?.price || 0
    });
  });
  
  // Estimar valores históricos com base em porcentagem do valor atual
  // Isso cria um gráfico mais suave e realista
  const oldestTransaction = relevantTransactions[0];
  const newestTransaction = relevantTransactions[relevantTransactions.length - 1];
  const timeRange = new Date(newestTransaction.timestamp).getTime() - new Date(oldestTransaction.timestamp).getTime();
  
  if (timeRange > 0) {
    const timePosition = (timestamp - new Date(oldestTransaction.timestamp).getTime()) / timeRange;
    
    // Calcular valor para cada ativo com base no preço ponderado
    assetMap.forEach((data, symbol) => {
      const currentPrice = currentPrices.find(p => p.symbol === symbol)?.price || 0;
      const estimatedPrice = currentPrice * (0.7 + (0.3 * timePosition));
      portfolioValue += data.amount * estimatedPrice;
    });
  } else {
    // Fallback para cálculo simples
    const { currentValue } = calculatePortfolioValue(currentAssets, currentPrices);
    portfolioValue = currentValue;
  }
  
  return portfolioValue;
}
