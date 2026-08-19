import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, CheckCircle, TrendingDown } from 'lucide-react';

interface RiskAnalysisCardProps {
  overallScore: number;
  diversificationScore: number;
  liquidityScore: number;
  concentrationRisk: number;
  volatilityRisk: number;
  recommendations: string[];
}

export const RiskAnalysisCard = (props: RiskAnalysisCardProps) => {
  const getRiskLevel = (score: number) => {
    if (score >= 80) return { label: 'Baixo', variant: 'default' as const, color: 'text-success' };
    if (score >= 60) return { label: 'Médio', variant: 'secondary' as const, color: 'text-warning' };
    return { label: 'Alto', variant: 'destructive' as const, color: 'text-destructive' };
  };

  const overallRisk = getRiskLevel(props.overallScore);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          Análise de Risco do Portfolio
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Risk Score */}
        <div className="text-center p-6 bg-muted/50 rounded-lg">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Shield className={`w-8 h-8 ${overallRisk.color}`} />
            <span className="text-4xl font-bold">{props.overallScore.toFixed(0)}</span>
          </div>
          <Badge variant={overallRisk.variant} className="mb-2">
            Risco {overallRisk.label}
          </Badge>
          <p className="text-sm text-muted-foreground">Score Geral de Segurança</p>
        </div>

        {/* Detailed Metrics */}
        <div className="space-y-4">
          {/* Diversification */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Diversificação
              </span>
              <span className="text-sm font-bold">{props.diversificationScore.toFixed(0)}%</span>
            </div>
            <Progress value={props.diversificationScore} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Distribuição entre diferentes ativos
            </p>
          </div>

          {/* Liquidity */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium flex items-center gap-2">
                <TrendingDown className="w-4 h-4" />
                Liquidez
              </span>
              <span className="text-sm font-bold">{props.liquidityScore.toFixed(0)}%</span>
            </div>
            <Progress value={props.liquidityScore} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Facilidade de converter posições em cash
            </p>
          </div>

          {/* Concentration Risk */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-warning" />
                Risco de Concentração
              </span>
              <span className="text-sm font-bold text-warning">
                {props.concentrationRisk.toFixed(0)}%
              </span>
            </div>
            <Progress value={props.concentrationRisk} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Exposição ao maior ativo individual
            </p>
          </div>

          {/* Volatility Risk */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                Risco de Volatilidade
              </span>
              <span className="text-sm font-bold text-destructive">
                {props.volatilityRisk.toFixed(0)}%
              </span>
            </div>
            <Progress value={props.volatilityRisk} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              Variação esperada dos retornos
            </p>
          </div>
        </div>

        {/* Recommendations */}
        <div className="pt-4 border-t">
          <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Recomendações
          </h4>
          <ul className="space-y-2">
            {props.recommendations.map((rec, index) => (
              <li key={index} className="flex items-start gap-2 text-sm">
                <CheckCircle className="w-4 h-4 mt-0.5 text-primary flex-shrink-0" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};
