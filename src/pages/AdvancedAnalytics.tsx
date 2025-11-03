import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AdvancedAnalyticsService } from '@/services/analytics/advancedAnalytics';
import { AdvancedMetricsCard } from '@/components/analytics/AdvancedMetricsCard';
import { RiskAnalysisCard } from '@/components/analytics/RiskAnalysisCard';
import { BenchmarkComparisonCard } from '@/components/analytics/BenchmarkComparisonCard';
import { PerformanceHistoryChart } from '@/components/analytics/PerformanceHistoryChart';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import type { AdvancedMetrics, RiskMetrics, BenchmarkData, PerformanceData } from '@/services/analytics/advancedAnalytics';

export default function AdvancedAnalytics() {
  const [userId, setUserId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<AdvancedMetrics | null>(null);
  const [riskMetrics, setRiskMetrics] = useState<RiskMetrics | null>(null);
  const [benchmarks, setBenchmarks] = useState<BenchmarkData[]>([]);
  const [performanceData, setPerformanceData] = useState<PerformanceData[]>([]);
  const [loading, setLoading] = useState(true);

  // Get current user
  useEffect(() => {
    const getCurrentUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      }
    };
    getCurrentUser();
  }, []);

  const loadAnalytics = async () => {
    if (!userId) {
      toast.error('Por favor, conecte sua carteira primeiro');
      return;
    }

    try {
      setLoading(true);

      // Load all analytics data in parallel
      const [metricsData, riskData, benchmarkData, performanceHistory] = await Promise.all([
        AdvancedAnalyticsService.calculateAdvancedMetrics(userId),
        AdvancedAnalyticsService.assessPortfolioRisk(userId),
        AdvancedAnalyticsService.getBenchmarkComparison(0, 0), // Will update with real values
        AdvancedAnalyticsService.getPerformanceHistory(userId, 30)
      ]);

      setMetrics(metricsData);
      setRiskMetrics(riskData);
      
      // Update benchmarks with real portfolio data
      const updatedBenchmarks = await AdvancedAnalyticsService.getBenchmarkComparison(
        metricsData.totalReturnPercentage,
        metricsData.volatility
      );
      setBenchmarks(updatedBenchmarks);
      
      setPerformanceData(performanceHistory);

      toast.success('Analytics atualizados com sucesso!');
    } catch (error) {
      console.error('Error loading analytics:', error);
      toast.error('Erro ao carregar analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();

    // Auto-refresh every 30 seconds
    const interval = setInterval(loadAnalytics, 30000);
    return () => clearInterval(interval);
  }, [userId]);

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Analytics Avançado</h1>
            <p className="text-muted-foreground">Análise completa do seu portfolio</p>
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-[400px] w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[500px]" />
          <Skeleton className="h-[500px]" />
        </div>
      </div>
    );
  }

  if (!userId) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Conecte sua carteira</h2>
          <p className="text-muted-foreground mb-4">
            Para acessar o analytics avançado, conecte sua carteira WhAiLe
          </p>
        </div>
      </div>
    );
  }

  if (!metrics || !riskMetrics) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <TrendingUp className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2">Sem dados disponíveis</h2>
          <p className="text-muted-foreground mb-4">
            Comece a fazer transações para ver suas analytics
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Analytics Avançado
          </h1>
          <p className="text-muted-foreground mt-1">
            Métricas em tempo real do blockchain
          </p>
        </div>
        <Button onClick={loadAnalytics} variant="outline" size="sm">
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </div>

      {/* Advanced Metrics */}
      <AdvancedMetricsCard {...metrics} />

      {/* Performance History Chart */}
      <PerformanceHistoryChart data={performanceData} />

      {/* Risk Analysis and Benchmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RiskAnalysisCard {...riskMetrics} />
        <BenchmarkComparisonCard 
          benchmarks={benchmarks} 
          portfolioReturn={metrics.totalReturnPercentage}
        />
      </div>
    </div>
  );
}
