import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, TrendingUp, Shield, Play, Pause, Trash2 } from 'lucide-react';
import { AdvancedTrading, StopLossOrder, BacktestResult } from '@/services/trading/advancedTrading';

export const AdvancedTradingTools = () => {
  const [activeOrders, setActiveOrders] = useState<StopLossOrder[]>([]);
  const [strategies, setStrategies] = useState<any[]>([]);
  const [backtestResults, setBacktestResults] = useState<BacktestResult | null>(null);
  const [copyPositions, setCopyPositions] = useState<any[]>([]);
  const [simulationResult, setSimulationResult] = useState<any>(null);

  // Stop Loss Form State
  const [orderForm, setOrderForm] = useState({
    asset: '',
    type: 'stop_loss' as const,
    triggerPrice: '',
    amount: ''
  });

  // Trade Simulation Form
  const [simForm, setSimForm] = useState({
    asset: 'BTC',
    action: 'buy' as const,
    amount: ''
  });

  useEffect(() => {
    setActiveOrders(AdvancedTrading.getActiveOrders());
    setStrategies(AdvancedTrading.getStrategies());
    setCopyPositions(AdvancedTrading.getCopyTradingPositions());
  }, []);

  const handleCreateOrder = () => {
    if (orderForm.asset && orderForm.triggerPrice && orderForm.amount) {
      const orderId = AdvancedTrading.createStopLoss(
        orderForm.asset,
        orderForm.type,
        parseFloat(orderForm.triggerPrice),
        parseFloat(orderForm.amount)
      );
      
      setActiveOrders(AdvancedTrading.getActiveOrders());
      setOrderForm({ asset: '', type: 'stop_loss', triggerPrice: '', amount: '' });
    }
  };

  const handleCancelOrder = (orderId: string) => {
    AdvancedTrading.cancelOrder(orderId);
    setActiveOrders(AdvancedTrading.getActiveOrders());
  };

  const handleBacktest = (strategyId: string) => {
    const result = AdvancedTrading.backtestStrategy(strategyId, '30d');
    setBacktestResults(result);
  };

  const handleSimulateTrade = () => {
    if (simForm.asset && simForm.amount) {
      const result = AdvancedTrading.simulateTrade(
        simForm.asset,
        simForm.action,
        parseFloat(simForm.amount)
      );
      setSimulationResult(result);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Shield className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Advanced Trading Tools</h2>
      </div>

      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="orders">Stop Loss Orders</TabsTrigger>
          <TabsTrigger value="strategies">Strategies</TabsTrigger>
          <TabsTrigger value="backtest">Backtesting</TabsTrigger>
          <TabsTrigger value="simulator">Trade Simulator</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Create Stop Loss Order</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <Input
                  placeholder="Asset (e.g., BTC)"
                  value={orderForm.asset}
                  onChange={(e) => setOrderForm(prev => ({ ...prev, asset: e.target.value }))}
                />
                <Select
                  value={orderForm.type}
                  onValueChange={(value) => setOrderForm(prev => ({ ...prev, type: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="stop_loss">Stop Loss</SelectItem>
                    <SelectItem value="take_profit">Take Profit</SelectItem>
                    <SelectItem value="trailing_stop">Trailing Stop</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Trigger Price"
                  type="number"
                  value={orderForm.triggerPrice}
                  onChange={(e) => setOrderForm(prev => ({ ...prev, triggerPrice: e.target.value }))}
                />
                <Input
                  placeholder="Amount"
                  type="number"
                  value={orderForm.amount}
                  onChange={(e) => setOrderForm(prev => ({ ...prev, amount: e.target.value }))}
                />
              </div>
              <Button onClick={handleCreateOrder} className="w-full">
                Create Order
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Active Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {activeOrders.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No active orders</p>
              ) : (
                <div className="space-y-3">
                  {activeOrders.map((order) => (
                    <div key={order.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{order.asset}</Badge>
                          <Badge variant={order.type === 'stop_loss' ? 'destructive' : 'default'}>
                            {order.type.replace('_', ' ')}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Trigger: ${order.triggerPrice} | Amount: {order.amount}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelOrder(order.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="strategies" className="space-y-4">
          {strategies.map((strategy) => (
            <Card key={strategy.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{strategy.name}</CardTitle>
                  <div className="flex items-center gap-2">
                    <Badge variant={strategy.riskLevel === 'conservative' ? 'secondary' : 
                                  strategy.riskLevel === 'moderate' ? 'outline' : 'destructive'}>
                      {strategy.riskLevel}
                    </Badge>
                    <Badge variant="outline">{strategy.followers} followers</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{strategy.description}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Return</p>
                    <p className="font-semibold text-success">+{strategy.performance.totalReturn}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Win Rate</p>
                    <p className="font-semibold">{strategy.performance.winRate}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Sharpe Ratio</p>
                    <p className="font-semibold">{strategy.performance.sharpeRatio}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Max Drawdown</p>
                    <p className="font-semibold text-destructive">{strategy.performance.maxDrawdown}%</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => handleBacktest(strategy.id)} variant="outline">
                    Backtest
                  </Button>
                  <Button>Copy Strategy</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="backtest" className="space-y-4">
          {backtestResults ? (
            <Card>
              <CardHeader>
                <CardTitle>Backtest Results: {backtestResults.strategy}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Return</p>
                    <p className="font-bold text-success">+{backtestResults.totalReturn}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Sharpe Ratio</p>
                    <p className="font-bold">{backtestResults.sharpeRatio}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Win Rate</p>
                    <p className="font-bold">{backtestResults.winRate}%</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Trades</p>
                    <p className="font-bold">{backtestResults.totalTrades}</p>
                  </div>
                </div>
                
                <div className="max-h-64 overflow-y-auto">
                  <h4 className="font-semibold mb-2">Recent Trades</h4>
                  <div className="space-y-2">
                    {backtestResults.trades.slice(0, 10).map((trade, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded text-sm">
                        <div className="flex items-center gap-2">
                          <Badge variant={trade.action === 'buy' ? 'default' : 'outline'}>
                            {trade.action}
                          </Badge>
                          <span>{trade.asset}</span>
                        </div>
                        <div className="text-right">
                          <p className={trade.pnl >= 0 ? 'text-success' : 'text-destructive'}>
                            {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {trade.date.toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <TrendingUp className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-muted-foreground">Run a backtest from the Strategies tab to see results</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="simulator" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Trade Simulator</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <Select
                  value={simForm.asset}
                  onValueChange={(value) => setSimForm(prev => ({ ...prev, asset: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BTC">Bitcoin</SelectItem>
                    <SelectItem value="ETH">Ethereum</SelectItem>
                    <SelectItem value="SOL">Solana</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={simForm.action}
                  onValueChange={(value) => setSimForm(prev => ({ ...prev, action: value as any }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="buy">Buy</SelectItem>
                    <SelectItem value="sell">Sell</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Amount"
                  type="number"
                  value={simForm.amount}
                  onChange={(e) => setSimForm(prev => ({ ...prev, amount: e.target.value }))}
                />
              </div>
              <Button onClick={handleSimulateTrade} className="w-full mb-4">
                Simulate Trade
              </Button>

              {simulationResult && (
                <div className="space-y-3 p-4 bg-muted rounded-lg">
                  <h4 className="font-semibold">Simulation Results</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Estimated Price</p>
                      <p className="font-semibold">${simulationResult.estimatedPrice.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Total Cost</p>
                      <p className="font-semibold">${simulationResult.totalCost.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Fees</p>
                      <p className="font-semibold">${simulationResult.fees.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Slippage</p>
                      <p className="font-semibold">{simulationResult.slippage.toFixed(3)}%</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Copy Trading Positions</CardTitle>
            </CardHeader>
            <CardContent>
              {copyPositions.length === 0 ? (
                <p className="text-center text-muted-foreground py-4">No copy trading positions</p>
              ) : (
                <div className="space-y-3">
                  {copyPositions.map((position) => (
                    <div key={position.id} className="p-3 bg-muted rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{position.asset}</Badge>
                          <span className="text-sm">Following {position.traderName}</span>
                        </div>
                        <Badge variant={position.pnl >= 0 ? 'default' : 'destructive'}>
                          {position.pnl >= 0 ? '+' : ''}${position.pnl}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Entry: ${position.entryPrice} | Current: ${position.currentPrice}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};