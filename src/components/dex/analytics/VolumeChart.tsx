import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { analyticsService, VolumePoint } from '@/services/dex/analyticsService';
import { formatCurrency } from '@/utils/cryptoFormatters';

interface VolumeChartProps {
  poolId?: string;
  title?: string;
}

export const VolumeChart: React.FC<VolumeChartProps> = ({ 
  poolId, 
  title = "Trading Volume & Fees" 
}) => {
  const [volumeData, setVolumeData] = useState<VolumePoint[]>([]);
  const [period, setPeriod] = useState<'24h' | '7d' | '30d'>('7d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadVolumeData();
  }, [poolId, period]);

  const loadVolumeData = async () => {
    setLoading(true);
    try {
      const data = await analyticsService.getVolumeHistory(poolId, period);
      setVolumeData(data);
    } catch (error) {
      console.error('Error loading volume data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    if (period === '24h') {
      return date.toLocaleTimeString('en-US', { hour: '2-digit' });
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const totalVolume = volumeData.reduce((sum, point) => sum + point.volume, 0);
  const totalFees = volumeData.reduce((sum, point) => sum + point.fees, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <div className="flex gap-4 mt-2 text-sm">
              <div>
                <span className="text-muted-foreground">Total Volume: </span>
                <span className="font-semibold">${formatCurrency(totalVolume, 0)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Total Fees: </span>
                <span className="font-semibold text-green-500">${formatCurrency(totalFees, 0)}</span>
              </div>
            </div>
          </div>
          
          <div className="flex gap-1">
            {(['24h', '7d', '30d'] as const).map((p) => (
              <Button
                key={p}
                variant={period === p ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPeriod(p)}
              >
                {p}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {loading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="text-muted-foreground">Loading chart...</div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={volumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis 
                dataKey="timestamp" 
                tickFormatter={formatTimestamp}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                tickFormatter={(value) => `$${formatCurrency(value / 1000000, 1)}M`}
                stroke="var(--muted-foreground)"
                tick={{ fontSize: 12 }}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (!active || !payload || !payload[0]) return null;
                  const data = payload[0].payload as VolumePoint;
                  return (
                    <div className="bg-background border border-border p-3 rounded-lg shadow-lg">
                      <p className="text-sm text-muted-foreground mb-2">
                        {new Date(data.timestamp).toLocaleString()}
                      </p>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Volume:</span>
                          <span className="font-medium">${formatCurrency(data.volume, 0)}</span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-muted-foreground">Fees:</span>
                          <span className="font-medium text-green-500">${formatCurrency(data.fees, 0)}</span>
                        </div>
                        <div className="flex justify-between gap-4 pt-1 border-t border-border">
                          <span className="text-muted-foreground">Fee Rate:</span>
                          <span className="font-medium">{((data.fees / data.volume) * 100).toFixed(2)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend 
                wrapperStyle={{ fontSize: '12px' }}
                iconType="square"
              />
              <Bar 
                dataKey="volume" 
                fill="hsl(var(--primary))" 
                name="Volume"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                dataKey="fees" 
                fill="hsl(var(--chart-2))" 
                name="Fees"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};
