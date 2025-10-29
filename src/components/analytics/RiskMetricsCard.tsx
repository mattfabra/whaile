import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, Shield, TrendingDown, Target } from "lucide-react";

interface RiskMetrics {
  riskScore: number;
  diversification: number;
  liquidity: number;
  concentration: number;
}

interface RiskMetricsCardProps {
  metrics: RiskMetrics;
}

export const RiskMetricsCard = ({ metrics }: RiskMetricsCardProps) => {
  const getRiskLevel = (score: number) => {
    if (score >= 80) return { label: "Low Risk", color: "text-success" };
    if (score >= 60) return { label: "Medium Risk", color: "text-warning" };
    return { label: "High Risk", color: "text-destructive" };
  };

  const riskLevel = getRiskLevel(metrics.riskScore);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Risk Analysis</h3>
        <div className={`flex items-center gap-2 ${riskLevel.color}`}>
          <Shield className="w-5 h-5" />
          <span className="font-semibold">{riskLevel.label}</span>
        </div>
      </div>

      <div className="space-y-6">
        {/* Overall Risk Score */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">Risk Score</span>
            </div>
            <span className="text-sm font-bold">{metrics.riskScore}/100</span>
          </div>
          <Progress value={metrics.riskScore} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            Higher score indicates lower risk
          </p>
        </div>

        {/* Diversification */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-chart-2" />
              <span className="text-sm font-medium">Diversification</span>
            </div>
            <span className="text-sm font-bold">{metrics.diversification}%</span>
          </div>
          <Progress value={metrics.diversification} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            Portfolio spread across different assets
          </p>
        </div>

        {/* Liquidity */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-chart-3" />
              <span className="text-sm font-medium">Liquidity</span>
            </div>
            <span className="text-sm font-bold">{metrics.liquidity}%</span>
          </div>
          <Progress value={metrics.liquidity} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            Ease of converting assets to cash
          </p>
        </div>

        {/* Concentration Risk */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-chart-4" />
              <span className="text-sm font-medium">Concentration Risk</span>
            </div>
            <span className="text-sm font-bold">{metrics.concentration}%</span>
          </div>
          <Progress value={metrics.concentration} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1">
            Risk from over-allocation to single assets
          </p>
        </div>
      </div>

      {/* Risk Recommendations */}
      <div className="mt-6 p-4 rounded-lg bg-muted/50 border border-border">
        <p className="text-sm font-medium mb-2">Recommendations</p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {metrics.diversification < 60 && (
            <li>• Consider diversifying across more assets</li>
          )}
          {metrics.concentration > 50 && (
            <li>• Reduce concentration in top holdings</li>
          )}
          {metrics.liquidity < 70 && (
            <li>• Increase allocation to liquid assets</li>
          )}
        </ul>
      </div>
    </Card>
  );
};
