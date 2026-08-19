import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { advancedTradingService } from "@/services/trading/advancedTradingService";
import { TrendingUp, Target, Zap, Users, Shield, Activity, BarChart3, LineChart } from "lucide-react";

export const AdvancedTradingHub: React.FC = () => {
  const [optionsChain, setOptionsChain] = useState<any[]>([]);
  const [futuresContracts, setFuturesContracts] = useState<any[]>([]);
  const [marginPositions, setMarginPositions] = useState<any[]>([]);
  const [topTraders, setTopTraders] = useState<any[]>([]);
  const [selectedOption, setSelectedOption] = useState<any>(null);
  const [orderForm, setOrderForm] = useState({
    action: 'buy',
    quantity: '',
    orderType: 'market'
  });

  const { toast } = useToast();

  useEffect(() => {
    loadTradingData();
  }, []);

  const loadTradingData = async () => {
    try {
      const [options, futures, positions, traders] = await Promise.all([
        advancedTradingService.getOptionsChain('ETH'),
        advancedTradingService.getFuturesContracts(),
        advancedTradingService.getMarginPositions('user123'),
        advancedTradingService.getTopTraders()
      ]);
      
      setOptionsChain(options.slice(0, 10)); // Show first 10
      setFuturesContracts(futures);
      setMarginPositions(positions);
      setTopTraders(traders);
    } catch (error) {
      console.error('Failed to load trading data:', error);
    }
  };

  const executeOptionsOrder = async () => {
    if (!selectedOption || !orderForm.quantity) return;

    try {
      const result = await advancedTradingService.executeOptionsOrder(
        selectedOption.id,
        orderForm.action as 'buy' | 'sell',
        parseInt(orderForm.quantity)
      );

      if (result.success) {
        toast({
          title: "Options Order Executed",
          description: `${orderForm.action} ${orderForm.quantity} contracts of ${selectedOption.underlying}`,
        });
        setOrderForm({ action: 'buy', quantity: '', orderType: 'market' });
        setSelectedOption(null);
      }
    } catch (error) {
      toast({
        title: "Order Failed",
        description: "Failed to execute options order",
        variant: "destructive",
      });
    }
  };

  const copyTrader = async (traderId: string) => {
    try {
      const result = await advancedTradingService.copyTrader(traderId, 1000, {
        copyRatio: 0.1,
        stopLoss: 10,
        maxRisk: 5
      });

      if (result.success) {
        toast({
          title: "Copy Trading Started",
          description: `Now copying trades from trader ${traderId}`,
        });
      }
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to start copy trading",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Advanced Trading Hub
          </CardTitle>
          <CardDescription>
            Options, futures, margin trading, and copy trading
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="options" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="options">Options</TabsTrigger>
              <TabsTrigger value="futures">Futures</TabsTrigger>
              <TabsTrigger value="margin">Margin</TabsTrigger>
              <TabsTrigger value="copy">Copy Trading</TabsTrigger>
            </TabsList>

            <TabsContent value="options" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Options Chain - ETH
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <Label>Available Options</Label>
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {optionsChain.map(option => (
                          <div 
                            key={option.id}
                            className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                              selectedOption?.id === option.id ? 'bg-primary/10 border-primary' : 'hover:bg-muted/50'
                            }`}
                            onClick={() => setSelectedOption(option)}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium">
                                  {option.underlying} ${option.strikePrice} {option.type.toUpperCase()}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Exp: {new Date(option.expirationDate).toLocaleDateString()}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-medium">${option.premium.toFixed(2)}</div>
                                <Badge variant={option.type === 'call' ? 'default' : 'secondary'}>
                                  {option.type}
                                </Badge>
                              </div>
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                              <span>IV: {(option.impliedVolatility * 100).toFixed(1)}%</span>
                              <span>Delta: {option.delta.toFixed(3)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {selectedOption ? (
                        <>
                          <Card className="bg-muted/50">
                            <CardHeader>
                              <CardTitle className="text-base">
                                {selectedOption.underlying} ${selectedOption.strikePrice} {selectedOption.type.toUpperCase()}
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <Label>Premium</Label>
                                  <div className="font-medium">${selectedOption.premium.toFixed(2)}</div>
                                </div>
                                <div>
                                  <Label>IV</Label>
                                  <div className="font-medium">{(selectedOption.impliedVolatility * 100).toFixed(1)}%</div>
                                </div>
                                <div>
                                  <Label>Delta</Label>
                                  <div className="font-medium">{selectedOption.delta.toFixed(3)}</div>
                                </div>
                                <div>
                                  <Label>Theta</Label>
                                  <div className="font-medium">{selectedOption.theta.toFixed(2)}</div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label>Action</Label>
                                <Select value={orderForm.action} onValueChange={(value) => 
                                  setOrderForm(prev => ({ ...prev, action: value }))
                                }>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="buy">Buy</SelectItem>
                                    <SelectItem value="sell">Sell</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-2">
                                <Label>Quantity</Label>
                                <Input
                                  type="number"
                                  placeholder="Contracts"
                                  value={orderForm.quantity}
                                  onChange={(e) => setOrderForm(prev => ({ ...prev, quantity: e.target.value }))}
                                />
                              </div>
                            </div>
                            <Button onClick={executeOptionsOrder} className="w-full">
                              Execute Options Order
                            </Button>
                          </div>
                        </>
                      ) : (
                        <div className="text-center text-muted-foreground py-8">
                          Select an option contract to place an order
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="futures" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Futures Contracts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {futuresContracts.map(contract => (
                      <div key={contract.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{contract.underlying} Perpetual</div>
                            <div className="text-sm text-muted-foreground">
                              Size: {contract.size} | Margin: ${contract.margin.toLocaleString()}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">${contract.price.toLocaleString()}</div>
                            <div className="text-sm text-muted-foreground">
                              Funding: {(contract.fundingRate * 100).toFixed(4)}%
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" variant="default">Long</Button>
                          <Button size="sm" variant="secondary">Short</Button>
                          <div className="ml-auto text-sm text-muted-foreground">
                            OI: {contract.openInterest.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="margin" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Margin Positions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {marginPositions.map(position => (
                      <div key={position.id} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              {position.asset}
                              <Badge variant={position.side === 'long' ? 'default' : 'destructive'}>
                                {position.side.toUpperCase()}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Size: {position.size} | Leverage: {position.leverage}x
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`font-medium ${position.pnl >= 0 ? 'text-success' : 'text-destructive'}`}>
                              {position.pnl >= 0 ? '+' : ''}${position.pnl.toFixed(2)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Entry: ${position.entryPrice.toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-4 text-sm">
                          <div>
                            <Label className="text-xs">Current Price</Label>
                            <div>${position.currentPrice.toLocaleString()}</div>
                          </div>
                          <div>
                            <Label className="text-xs">Margin</Label>
                            <div>${position.margin.toFixed(2)}</div>
                          </div>
                          <div>
                            <Label className="text-xs">Liq. Price</Label>
                            <div>${position.liquidationPrice.toLocaleString()}</div>
                          </div>
                        </div>
                        <div className="mt-3 flex gap-2">
                          <Button size="sm" variant="outline">Add Margin</Button>
                          <Button size="sm" variant="outline">Adjust Leverage</Button>
                          <Button size="sm" variant="destructive">Close</Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="copy" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Top Copy Traders
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {topTraders.map(trader => (
                      <div key={trader.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                              <Users className="h-6 w-6" />
                            </div>
                            <div>
                              <div className="font-medium">{trader.username}</div>
                              <div className="text-sm text-muted-foreground">
                                {trader.followers.toLocaleString()} followers
                              </div>
                              <div className="flex gap-1 mt-1">
                                {trader.strategies.map(strategy => (
                                  <Badge key={strategy} variant="outline" className="text-xs">
                                    {strategy}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                          <Button 
                            size="sm"
                            onClick={() => copyTrader(trader.id)}
                          >
                            Copy
                          </Button>
                        </div>
                        
                        <div className="mt-4 grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <Label className="text-xs">Total Return</Label>
                            <div className="font-medium text-success">+{trader.totalReturn}%</div>
                          </div>
                          <div>
                            <Label className="text-xs">Win Rate</Label>
                            <div className="font-medium">{trader.winRate}%</div>
                          </div>
                          <div>
                            <Label className="text-xs">Max DD</Label>
                            <div className="font-medium text-destructive">-{trader.maxDrawdown}%</div>
                          </div>
                          <div>
                            <Label className="text-xs">Risk Score</Label>
                            <div className="flex items-center gap-1">
                              <div className="font-medium">{trader.riskScore}/10</div>
                              <div className="flex">
                                {Array.from({ length: 5 }, (_, i) => (
                                  <div 
                                    key={i} 
                                    className={`w-2 h-2 rounded-full ${
                                      i < trader.riskScore / 2 ? 'bg-primary' : 'bg-muted'
                                    }`} 
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 p-3 bg-muted/50 rounded-lg">
                          <div className="flex justify-between text-sm">
                            <span>Subscription Fee:</span>
                            <span>{trader.subscription.fee}%</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Min. Amount:</span>
                            <span>${trader.subscription.minAmount.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>AUM:</span>
                            <span>${(trader.aum / 1000000).toFixed(1)}M</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};