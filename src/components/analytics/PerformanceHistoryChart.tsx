import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Activity } from 'lucide-react';

interface PerformanceData {
  timestamp: number;
  date: string;
  portfolioValue: number;
  dailyReturn: number;
  cumulativeReturn: number;
}

interface PerformanceHistoryChartProps {
  data: PerformanceData[];
}

export const PerformanceHistoryChart = ({ data }: PerformanceHistoryChartProps) => {
  const formatCurrency = (value: number) => 
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact' }).format(value);

  const formatPercent = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;

  const isPositiveTrend = data.length > 0 && data[data.length - 1].cumulativeReturn >= 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          Performance Histórica
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={isPositiveTrend ? "hsl(var(--chart-1))" : "hsl(var(--chart-5))"} stopOpacity={0.3}/>
                  <stop offset="95%" stopColor={isPositiveTrend ? "hsl(var(--chart-1))" : "hsl(var(--chart-5))"} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="date" 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                className="text-xs"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                tickFormatter={formatCurrency}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  padding: '12px'
                }}
                labelStyle={{ color: 'hsl(var(--foreground))', fontWeight: 'bold' }}
                formatter={(value: any, name: string) => {
                  if (name === 'portfolioValue') return [formatCurrency(value), 'Valor'];
                  if (name === 'dailyReturn') return [formatPercent(value), 'Retorno Diário'];
                  if (name === 'cumulativeReturn') return [formatPercent(value), 'Retorno Acumulado'];
                  return [value, name];
                }}
              />
              <Area
                type="monotone"
                dataKey="portfolioValue"
                stroke={isPositiveTrend ? "hsl(var(--chart-1))" : "hsl(var(--chart-5))"}
                strokeWidth={2}
                fill="url(#colorValue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t">
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Valor Atual</p>
            <p className="font-semibold">
              {data.length > 0 ? formatCurrency(data[data.length - 1].portfolioValue) : '-'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Retorno do Período</p>
            <p className={`font-semibold ${isPositiveTrend ? 'text-success' : 'text-destructive'}`}>
              {data.length > 0 ? formatPercent(data[data.length - 1].cumulativeReturn) : '-'}
            </p>
          </div>
          <div className="text-center">
            <p className="text-xs text-muted-foreground mb-1">Dias Analisados</p>
            <p className="font-semibold">{data.length}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
