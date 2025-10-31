import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/cryptoFormatters';

interface PoolData {
  id: string;
  name: string;
  token0_symbol: string;
  token1_symbol: string;
  total_value_locked: number;
  volume_24h: number;
  apy: number;
  fees_24h: number;
}

export const TopPools: React.FC = () => {
  const [pools, setPools] = useState<PoolData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopPools();
  }, []);

  const loadTopPools = async () => {
    try {
      const { data, error } = await supabase
        .from('pools')
        .select('id, name, token0_symbol, token1_symbol, total_value_locked, volume_24h, apy, fees_24h')
        .eq('is_active', true)
        .order('total_value_locked', { ascending: false })
        .limit(10);

      if (error) throw error;
      setPools(data || []);
    } catch (error) {
      console.error('Error loading top pools:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Pools by TVL</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-12 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Pools by TVL</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Pool</TableHead>
              <TableHead className="text-right">TVL</TableHead>
              <TableHead className="text-right">24h Volume</TableHead>
              <TableHead className="text-right">APY</TableHead>
              <TableHead className="text-right">24h Fees</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pools.map((pool, index) => (
              <TableRow key={pool.id}>
                <TableCell className="font-medium">{index + 1}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {pool.token0_symbol}/{pool.token1_symbol}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right font-medium">
                  ${formatCurrency(pool.total_value_locked, 0)}
                </TableCell>
                <TableCell className="text-right">
                  ${formatCurrency(pool.volume_24h, 0)}
                </TableCell>
                <TableCell className="text-right">
                  <Badge variant={pool.apy > 10 ? 'default' : 'secondary'}>
                    {pool.apy.toFixed(2)}%
                  </Badge>
                </TableCell>
                <TableCell className="text-right text-green-600">
                  ${formatCurrency(pool.fees_24h, 2)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {pools.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No pool data available
          </div>
        )}
      </CardContent>
    </Card>
  );
};
