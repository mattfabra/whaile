import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { impermanentLossService } from '@/services/dex/impermanentLossService';
import { TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

export const ImpermanentLossCalculator = () => {
  const [initialToken0, setInitialToken0] = useState('1000');
  const [initialToken1, setInitialToken1] = useState('2000');
  const [initialPrice0, setInitialPrice0] = useState('2000');
  const [initialPrice1, setInitialPrice1] = useState('1');
  const [currentPrice0, setCurrentPrice0] = useState('2500');
  const [currentPrice1, setCurrentPrice1] = useState('1');
  const [fees, setFees] = useState('50');

  const calculateIL = () => {
    const init0 = parseFloat(initialToken0) || 0;
    const init1 = parseFloat(initialToken1) || 0;
    const initP0 = parseFloat(initialPrice0) || 1;
    const initP1 = parseFloat(initialPrice1) || 1;
    const currP0 = parseFloat(currentPrice0) || 1;
    const currP1 = parseFloat(currentPrice1) || 1;
    const feesEarned = parseFloat(fees) || 0;

    // Calculate current token amounts using constant product
    const k = init0 * init1;
    const priceRatio = currP0 / currP1;
    const curr0 = Math.sqrt(k / priceRatio);
    const curr1 = Math.sqrt(k * priceRatio);

    return impermanentLossService.calculateImpermanentLoss(
      init0, init1, initP0, initP1,
      curr0, curr1, currP0, currP1,
      feesEarned
    );
  };

  const ilData = calculateIL();
  const riskLevel = impermanentLossService.getILRiskLevel(ilData.impermanentLossPercentage);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Impermanent Loss Calculator</CardTitle>
        <CardDescription>
          Calculate potential impermanent loss for your liquidity position
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-4">
            <h3 className="font-semibold">Initial Position</h3>
            <div>
              <Label>Token A Amount</Label>
              <Input
                type="number"
                value={initialToken0}
                onChange={(e) => setInitialToken0(e.target.value)}
              />
            </div>
            <div>
              <Label>Token B Amount</Label>
              <Input
                type="number"
                value={initialToken1}
                onChange={(e) => setInitialToken1(e.target.value)}
              />
            </div>
            <div>
              <Label>Token A Price ($)</Label>
              <Input
                type="number"
                value={initialPrice0}
                onChange={(e) => setInitialPrice0(e.target.value)}
              />
            </div>
            <div>
              <Label>Token B Price ($)</Label>
              <Input
                type="number"
                value={initialPrice1}
                onChange={(e) => setInitialPrice1(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold">Current Prices</h3>
            <div>
              <Label>Current Token A Price ($)</Label>
              <Input
                type="number"
                value={currentPrice0}
                onChange={(e) => setCurrentPrice0(e.target.value)}
              />
            </div>
            <div>
              <Label>Current Token B Price ($)</Label>
              <Input
                type="number"
                value={currentPrice1}
                onChange={(e) => setCurrentPrice1(e.target.value)}
              />
            </div>
            <div>
              <Label>Fees Earned ($)</Label>
              <Input
                type="number"
                value={fees}
                onChange={(e) => setFees(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="border-t pt-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className={riskLevel.color} />
            <span className={`font-semibold ${riskLevel.color}`}>
              {riskLevel.message}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Impermanent Loss</CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${riskLevel.color}`}>
                  {ilData.impermanentLossPercentage.toFixed(2)}%
                </div>
                <div className="text-sm text-muted-foreground">
                  ${Math.abs(ilData.impermanentLoss).toFixed(2)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Current Value</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${ilData.currentValue.toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">
                  In liquidity pool
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Hold Value</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  ${ilData.holdValue.toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">
                  If not providing liquidity
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Fees Earned</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-500">
                  +${ilData.feesEarned.toFixed(2)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Net Profit/Loss</CardDescription>
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold flex items-center gap-2 ${
                  ilData.netProfitLoss >= 0 ? 'text-green-500' : 'text-red-500'
                }`}>
                  {ilData.netProfitLoss >= 0 ? <TrendingUp /> : <TrendingDown />}
                  {ilData.netProfitLoss >= 0 ? '+' : ''}${ilData.netProfitLoss.toFixed(2)}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="text-sm text-muted-foreground">
            <p>Price Ratio Change: {ilData.priceRatioChange.toFixed(2)}%</p>
            <p className="mt-2">
              Note: Impermanent loss is the difference between holding tokens versus providing 
              liquidity. Fees earned can offset or exceed impermanent loss over time.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
