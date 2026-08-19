import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Percent } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/cryptoFormatters';
import { useToast } from '@/hooks/use-toast';

interface LPPosition {
  id: string;
  pool_id: string;
  asset_symbol: string;
  amount: number;
  initial_value: number;
  current_value: number;
  earned_rewards: number;
  opened_at: string;
}

export const LPProfitTracker: React.FC = () => {
  const [positions, setPositions] = useState<LPPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalProfit, setTotalProfit] = useState(0);
  const [totalROI, setTotalROI] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    loadPositions();
  }, []);

  const loadPositions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('positions')
        .select('*')
        .eq('user_id', user.id)
        .eq('position_type', 'liquidity')
        .eq('is_active', true);

      if (error) throw error;

      const positionsData = data || [];
      setPositions(positionsData);

      // Calculate totals
      const profit = positionsData.reduce((sum, pos) => 
        sum + (pos.current_value - pos.initial_value) + pos.earned_rewards, 0
      );
      const totalInitial = positionsData.reduce((sum, pos) => sum + pos.initial_value, 0);
      const roi = totalInitial > 0 ? (profit / totalInitial) * 100 : 0;

      setTotalProfit(profit);
      setTotalROI(roi);
    } catch (error) {
      console.error('Error loading LP positions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load LP positions',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateDaysActive = (openedAt: string) => {
    const days = Math.floor((Date.now() - new Date(openedAt).getTime()) / (1000 * 60 * 60 * 24));
    return days;
  };

  const calculatePositionProfit = (position: LPPosition) => {
    return (position.current_value - position.initial_value) + position.earned_rewards;
  };

  const calculatePositionROI = (position: LPPosition) => {
    const profit = calculatePositionProfit(position);
    return position.initial_value > 0 ? (profit / position.initial_value) * 100 : 0;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>LP Profit Tracker</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-20 bg-muted animate-pulse rounded" />
            <div className="h-40 bg-muted animate-pulse rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>LP Profit Tracker</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Profit/Loss</p>
                  <p className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {totalProfit >= 0 ? '+' : ''}${formatCurrency(totalProfit, 2)}
                  </p>
                </div>
                {totalProfit >= 0 ? (
                  <TrendingUp className="h-8 w-8 text-success" />
                ) : (
                  <TrendingDown className="h-8 w-8 text-destructive" />
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total ROI</p>
                  <p className={`text-2xl font-bold ${totalROI >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {totalROI >= 0 ? '+' : ''}{totalROI.toFixed(2)}%
                  </p>
                </div>
                <Percent className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Positions</p>
                  <p className="text-2xl font-bold">{positions.length}</p>
                </div>
                <DollarSign className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Individual Positions */}
        <div className="space-y-3">
          <h3 className="font-semibold">Position Breakdown</h3>
          {positions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No active LP positions</p>
              <p className="text-sm mt-2">Add liquidity to start tracking profits</p>
            </div>
          ) : (
            positions.map(position => {
              const profit = calculatePositionProfit(position);
              const roi = calculatePositionROI(position);
              const daysActive = calculateDaysActive(position.opened_at);

              return (
                <Card key={position.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="font-semibold">{position.asset_symbol}</p>
                        <p className="text-xs text-muted-foreground">
                          Active for {daysActive} days
                        </p>
                      </div>
                      <Badge variant={profit >= 0 ? 'default' : 'destructive'}>
                        {profit >= 0 ? '+' : ''}{roi.toFixed(2)}%
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-muted-foreground">Initial</p>
                        <p className="font-medium">${formatCurrency(position.initial_value, 2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Current</p>
                        <p className="font-medium">${formatCurrency(position.current_value, 2)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Rewards</p>
                        <p className="font-medium text-success">
                          ${formatCurrency(position.earned_rewards, 2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">P/L</p>
                        <p className={`font-medium ${profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                          {profit >= 0 ? '+' : ''}${formatCurrency(profit, 2)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
};
