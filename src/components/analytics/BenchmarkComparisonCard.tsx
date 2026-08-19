import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Activity } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface BenchmarkData {
  name: string;
  symbol: string;
  return: number;
  volatility: number;
  correlation: number;
  alpha: number;
  beta: number;
}

interface BenchmarkComparisonCardProps {
  benchmarks: BenchmarkData[];
  portfolioReturn: number;
}

export const BenchmarkComparisonCard = ({ benchmarks, portfolioReturn }: BenchmarkComparisonCardProps) => {
  const formatPercent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          Comparação com Benchmarks
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {benchmarks.map((benchmark) => (
            <div key={benchmark.symbol} className="p-4 border rounded-lg space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className="font-semibold">{benchmark.name}</h4>
                  <p className="text-xs text-muted-foreground">{benchmark.symbol}</p>
                </div>
                <Badge variant={benchmark.alpha >= 0 ? "default" : "secondary"}>
                  Alpha: {formatPercent(benchmark.alpha)}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs mb-1">Retorno</p>
                  <div className={`font-semibold flex items-center gap-1 ${benchmark.return >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {benchmark.return >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {formatPercent(benchmark.return)}
                  </div>
                </div>

                <div>
                  <p className="text-muted-foreground text-xs mb-1">Volatilidade</p>
                  <div className="font-semibold">{benchmark.volatility.toFixed(2)}%</div>
                </div>

                <div>
                  <p className="text-muted-foreground text-xs mb-1">Correlação</p>
                  <div className="flex items-center gap-2">
                    <Progress value={benchmark.correlation * 100} className="h-2 flex-1" />
                    <span className="font-semibold text-xs">{benchmark.correlation.toFixed(2)}</span>
                  </div>
                </div>

                <div>
                  <p className="text-muted-foreground text-xs mb-1">Beta</p>
                  <div className="font-semibold">{benchmark.beta.toFixed(2)}</div>
                </div>
              </div>

              {/* Performance vs Portfolio */}
              <div className="pt-2 border-t">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">vs Seu Portfolio:</span>
                  <span className={`font-semibold ${portfolioReturn >= benchmark.return ? 'text-success' : 'text-destructive'}`}>
                    {portfolioReturn >= benchmark.return ? '+' : ''}{(portfolioReturn - benchmark.return).toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
