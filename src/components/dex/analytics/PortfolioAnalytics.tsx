import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { analyticsService, PortfolioSnapshot, UserTransaction } from '@/services/dex/analyticsService';
import { formatCurrency } from '@/utils/cryptoFormatters';
import { TrendingUp, TrendingDown, Activity, DollarSign, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export const PortfolioAnalytics: React.FC = () => {
  const { user } = useAuth();
  const [portfolioData, setPortfolioData] = useState<PortfolioSnapshot[]>([]);
  const [transactions, setTransactions] = useState<UserTransaction[]>([]);
  const [period, setPeriod] = useState<'24h' | '7d' | '30d'>('7d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, period]);

  const loadData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const [portfolio, txs] = await Promise.all([
        analyticsService.getPortfolioHistory(user.id, period),
        analyticsService.getUserTransactions(user.id, 10)
      ]);
      
      setPortfolioData(portfolio);
      setTransactions(txs);
    } catch (error) {
      console.error('Error loading portfolio analytics:', error);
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

  const currentSnapshot = portfolioData.length > 0 ? portfolioData[portfolioData.length - 1] : null;
  const isPositive = currentSnapshot ? currentSnapshot.profitPercent >= 0 : false;

  if (!user) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            Please login to view portfolio analytics
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="text-2xl font-bold mt-1">
                  ${formatCurrency(currentSnapshot?.totalValue || 0, 2)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total P&L</p>
                <p className={`text-2xl font-bold mt-1 ${isPositive ? 'text-success' : 'text-destructive'}`}>
                  {isPositive ? '+' : ''}${formatCurrency(currentSnapshot?.profit || 0, 2)}
                </p>
              </div>
              {isPositive ? (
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
                <p className="text-sm text-muted-foreground">ROI</p>
                <p className={`text-2xl font-bold mt-1 ${isPositive ? 'text-success' : 'text-destructive'}`}>
                  {isPositive ? '+' : ''}{currentSnapshot?.profitPercent.toFixed(2) || 0}%
                </p>
              </div>
              <Activity className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Portfolio Value Over Time</CardTitle>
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
              <LineChart data={portfolioData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={isPositive ? "#10b981" : "#ef4444"} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={formatTimestamp}
                  stroke="var(--muted-foreground)"
                  tick={{ fontSize: 12 }}
                />
                <YAxis 
                  tickFormatter={(value) => `$${formatCurrency(value, 0)}`}
                  stroke="var(--muted-foreground)"
                  tick={{ fontSize: 12 }}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload[0]) return null;
                    const data = payload[0].payload as PortfolioSnapshot;
                    return (
                      <div className="bg-background border border-border p-3 rounded-lg shadow-lg">
                        <p className="text-sm text-muted-foreground mb-2">
                          {new Date(data.timestamp).toLocaleString()}
                        </p>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">Value:</span>
                            <span className="font-medium">${formatCurrency(data.totalValue, 2)}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">P&L:</span>
                            <span className={`font-medium ${data.profit >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {data.profit >= 0 ? '+' : ''}${formatCurrency(data.profit, 2)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted-foreground">ROI:</span>
                            <span className={`font-medium ${data.profitPercent >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {data.profitPercent >= 0 ? '+' : ''}{data.profitPercent.toFixed(2)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="totalValue" 
                  stroke={isPositive ? "#10b981" : "#ef4444"}
                  strokeWidth={2}
                  dot={false}
                  fill="url(#colorValue)"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No transactions yet
            </div>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div 
                  key={tx.id} 
                  className="flex items-center justify-between p-3 rounded-lg bg-accent/30 hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${
                      tx.type === 'swap' ? 'bg-primary/20' : 
                      tx.type === 'add_liquidity' ? 'bg-success/20' : 'bg-destructive/20'
                    }`}>
                      {tx.type === 'add_liquidity' ? (
                        <ArrowDownRight className="h-4 w-4 text-success" />
                      ) : tx.type === 'remove_liquidity' ? (
                        <ArrowUpRight className="h-4 w-4 text-destructive" />
                      ) : (
                        <Activity className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-sm">
                        {tx.type === 'swap' ? 'Swap' : 
                         tx.type === 'add_liquidity' ? 'Add Liquidity' : 'Remove Liquidity'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {tx.tokenIn} {tx.tokenOut}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-medium text-sm">
                      {formatCurrency(tx.amountOut, 4)} {tx.tokenOut}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(tx.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
