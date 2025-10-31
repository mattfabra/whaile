import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Activity } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const PoolPerformanceChart: React.FC = () => {
  const [selectedPool, setSelectedPool] = useState<string>('all');
  const [pools, setPools] = useState<Array<{ id: string; name: string }>>([]);
  const [data, setData] = useState<Array<{ date: string; volume: number; tvl: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPools();
  }, []);

  useEffect(() => {
    loadChartData();
  }, [selectedPool]);

  const loadPools = async () => {
    try {
      const { data, error } = await supabase
        .from('pools')
        .select('id, name')
        .eq('is_active', true)
        .limit(10);

      if (error) throw error;
      setPools(data || []);
    } catch (error) {
      console.error('Error loading pools:', error);
    }
  };

  const loadChartData = async () => {
    setLoading(true);
    try {
      // Generate mock historical data for the last 30 days
      const days = 30;
      const mockData = Array.from({ length: days }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (days - i));
        
        return {
          date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          volume: Math.random() * 1000000 + 500000,
          tvl: Math.random() * 5000000 + 2000000
        };
      });

      setData(mockData);
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Pool Performance
          </CardTitle>
          <Select value={selectedPool} onValueChange={setSelectedPool}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Pools</SelectItem>
              {pools.map(pool => (
                <SelectItem key={pool.id} value={pool.id}>
                  {pool.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-[300px] flex items-center justify-center">
            <div className="animate-pulse text-muted-foreground">Loading chart data...</div>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="date" 
                className="text-xs"
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis 
                yAxisId="left"
                className="text-xs"
                stroke="hsl(var(--muted-foreground))"
                tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                className="text-xs"
                stroke="hsl(var(--muted-foreground))"
                tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px'
                }}
                formatter={(value: number, name: string) => [
                  `$${value.toLocaleString()}`,
                  name === 'volume' ? 'Volume' : 'TVL'
                ]}
              />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="volume"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={false}
                name="Volume"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="tvl"
                stroke="hsl(var(--chart-2))"
                strokeWidth={2}
                dot={false}
                name="TVL"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};
