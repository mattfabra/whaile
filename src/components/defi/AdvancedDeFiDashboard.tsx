import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Zap, TrendingUp, Target, AlertTriangle } from 'lucide-react';

const AdvancedDeFiDashboard: React.FC = () => {
  const [leverage, setLeverage] = useState(10);
  const [amount, setAmount] = useState('');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Advanced DeFi</h2>
        <p className="text-muted-foreground">
          Flash loans, options, perpetuals, and advanced trading strategies
        </p>
      </div>

      <Tabs defaultValue="flash-loans" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="flash-loans">Flash Loans</TabsTrigger>
          <TabsTrigger value="options">Options</TabsTrigger>
          <TabsTrigger value="perpetuals">Perpetuals</TabsTrigger>
          <TabsTrigger value="leverage">Leverage</TabsTrigger>
        </TabsList>

        {/* Flash Loans */}
        <TabsContent value="flash-loans" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                Flash Loans
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                <p className="text-sm font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
                  ⚡ What are Flash Loans?
                </p>
                <p className="text-sm text-yellow-800 dark:text-yellow-200">
                  Uncollateralized loans that must be borrowed and repaid within the same transaction. 
                  Perfect for arbitrage and refinancing.
                </p>
              </div>

              <div className="space-y-2">
                <Label>Loan Amount</Label>
                <Input
                  type="number"
                  placeholder="10000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Asset</Label>
                <Input placeholder="USDC" />
              </div>

              <div className="p-4 border rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Loan Fee (0.09%)</span>
                  <span className="font-medium">${(Number(amount) * 0.0009).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Profit</span>
                  <span className="font-medium text-green-600">${(Number(amount) * 0.005).toFixed(2)}</span>
                </div>
              </div>

              <Button className="w-full" size="lg">
                <Zap className="mr-2 h-4 w-4" />
                Execute Flash Loan
              </Button>
            </CardContent>
          </Card>

          {/* Arbitrage Opportunities */}
          <Card>
            <CardHeader>
              <CardTitle>Arbitrage Opportunities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[
                  { pair: 'ETH/USDC', buy: 'Uniswap', sell: 'Sushiswap', profit: '$150', percent: '+0.5%' },
                  { pair: 'BTC/USDT', buy: 'PancakeSwap', sell: 'Uniswap', profit: '$300', percent: '+0.3%' },
                ].map((opp, i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{opp.pair}</p>
                      <p className="text-sm text-muted-foreground">
                        Buy: {opp.buy} → Sell: {opp.sell}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-600">{opp.profit}</p>
                      <Badge variant="outline">{opp.percent}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Options */}
        <TabsContent value="options" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Options Trading
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Button variant="outline" className="h-20">
                  <div className="text-center">
                    <TrendingUp className="h-6 w-6 mx-auto mb-1 text-green-500" />
                    <p className="font-semibold">Call Option</p>
                    <p className="text-xs text-muted-foreground">Bullish bet</p>
                  </div>
                </Button>
                <Button variant="outline" className="h-20">
                  <div className="text-center">
                    <TrendingUp className="h-6 w-6 mx-auto mb-1 text-red-500 rotate-180" />
                    <p className="font-semibold">Put Option</p>
                    <p className="text-xs text-muted-foreground">Bearish bet</p>
                  </div>
                </Button>
              </div>

              <div className="space-y-2">
                <Label>Asset</Label>
                <Input placeholder="ETH" />
              </div>

              <div className="space-y-2">
                <Label>Strike Price</Label>
                <Input type="number" placeholder="3000" />
              </div>

              <div className="space-y-2">
                <Label>Expiry</Label>
                <select className="w-full px-3 py-2 border rounded-md">
                  <option>7 days</option>
                  <option>30 days</option>
                  <option>90 days</option>
                </select>
              </div>

              <div className="p-4 border rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Premium</span>
                  <span className="font-medium">$150.00</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Break-even</span>
                  <span className="font-medium">$3,150.00</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Max Profit</span>
                  <span className="font-medium text-green-600">Unlimited</span>
                </div>
              </div>

              <Button className="w-full" size="lg">Buy Call Option</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Perpetuals */}
        <TabsContent value="perpetuals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Perpetual Futures</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-orange-50 dark:bg-orange-950 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-orange-900 dark:text-orange-100">
                      High Risk Trading
                    </p>
                    <p className="text-sm text-orange-800 dark:text-orange-200">
                      Perpetual contracts are highly leveraged. You can lose more than your initial investment.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Asset</Label>
                <Input placeholder="BTC" />
              </div>

              <div className="space-y-2">
                <Label>Leverage: {leverage}x</Label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={leverage}
                  onChange={(e) => setLeverage(Number(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label>Position Size</Label>
                <Input type="number" placeholder="1.0" />
              </div>

              <div className="p-4 border rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Required Margin</span>
                  <span className="font-medium">$1,000.00</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Liquidation Price</span>
                  <span className="font-medium text-red-600">$90,000.00</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Funding Rate</span>
                  <span className="font-medium">0.01%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Button className="bg-green-600 hover:bg-green-700">
                  Long (Buy)
                </Button>
                <Button className="bg-red-600 hover:bg-red-700">
                  Short (Sell)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Leverage Trading */}
        <TabsContent value="leverage" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Leverage Trading</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Borrow funds to increase your trading position size. Available soon.
              </p>
              <Button className="w-full" variant="outline" disabled>
                Coming Soon
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdvancedDeFiDashboard;
