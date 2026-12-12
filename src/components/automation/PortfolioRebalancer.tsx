import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { BarChart3, Target, AlertTriangle, CheckCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface AssetAllocation {
  symbol: string;
  name: string;
  targetPercentage: number;
  currentPercentage: number;
  currentValue: number;
  deviation: number;
}

interface RebalanceRule {
  id: string;
  name: string;
  threshold: number;
  frequency: 'daily' | 'weekly' | 'monthly';
  isActive: boolean;
  lastRebalance: Date;
}

export const PortfolioRebalancer: React.FC = () => {
  const [allocations, setAllocations] = useState<AssetAllocation[]>([
    {
      symbol: 'BTC',
      name: 'Bitcoin',
      targetPercentage: 40,
      currentPercentage: 45,
      currentValue: 22500,
      deviation: 5
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      targetPercentage: 30,
      currentPercentage: 25,
      currentValue: 12500,
      deviation: -5
    },
    {
      symbol: 'ADA',
      name: 'Cardano',
      targetPercentage: 20,
      currentPercentage: 22,
      currentValue: 11000,
      deviation: 2
    },
    {
      symbol: 'DOT',
      name: 'Polkadot',
      targetPercentage: 10,
      currentPercentage: 8,
      currentValue: 4000,
      deviation: -2
    }
  ]);

  const [rebalanceRules, setRebalanceRules] = useState<RebalanceRule[]>([
    {
      id: '1',
      name: 'Conservative Rebalance',
      threshold: 5,
      frequency: 'monthly',
      isActive: true,
      lastRebalance: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
    },
    {
      id: '2',
      name: 'Aggressive Rebalance',
      threshold: 3,
      frequency: 'weekly',
      isActive: false,
      lastRebalance: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    }
  ]);

  const [newTargetPercentages, setNewTargetPercentages] = useState<Record<string, string>>({});
  const { toast } = useToast();

  const totalValue = allocations.reduce((sum, allocation) => sum + allocation.currentValue, 0);
  const needsRebalancing = allocations.some(allocation => Math.abs(allocation.deviation) >= 5);

  const handleTargetChange = (symbol: string, value: string) => {
    setNewTargetPercentages(prev => ({
      ...prev,
      [symbol]: value
    }));
  };

  const updateTargets = () => {
    const updatedAllocations = allocations.map(allocation => {
      const newTarget = newTargetPercentages[allocation.symbol];
      if (newTarget) {
        const targetPercentage = parseFloat(newTarget);
        const deviation = allocation.currentPercentage - targetPercentage;
        return {
          ...allocation,
          targetPercentage,
          deviation
        };
      }
      return allocation;
    });

    setAllocations(updatedAllocations);
    setNewTargetPercentages({});

    toast({
      title: "Targets Updated",
      description: "Portfolio allocation targets have been updated",
    });
  };

  const executeRebalance = () => {
    // Simulate rebalancing
    const rebalancedAllocations = allocations.map(allocation => ({
      ...allocation,
      currentPercentage: allocation.targetPercentage,
      deviation: 0
    }));

    setAllocations(rebalancedAllocations);

    toast({
      title: "Portfolio Rebalanced",
      description: "Your portfolio has been successfully rebalanced",
    });
  };

  const toggleRule = (ruleId: string) => {
    setRebalanceRules(rules => 
      rules.map(rule => 
        rule.id === ruleId ? { ...rule, isActive: !rule.isActive } : rule
      )
    );
  };

  const getDeviationColor = (deviation: number) => {
    const abs = Math.abs(deviation);
    if (abs >= 5) return 'text-destructive';
    if (abs >= 3) return 'text-warning';
    return 'text-success';
  };

  const getProgressColor = (deviation: number) => {
    const abs = Math.abs(deviation);
    if (abs >= 5) return 'bg-destructive';
    if (abs >= 3) return 'bg-warning';
    return 'bg-success';
  };

  return (
    <div className="space-y-6">
      {/* Portfolio Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Portfolio Allocation
            </CardTitle>
            <div className="flex items-center gap-2">
              {needsRebalancing ? (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Needs Rebalancing
                </Badge>
              ) : (
                <Badge variant="default" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Balanced
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-2xl font-bold">${totalValue.toLocaleString()}</div>
              <div className="text-sm text-muted-foreground">Total Portfolio Value</div>
            </div>

            <div className="space-y-3">
              {allocations.map((allocation) => (
                <div key={allocation.symbol} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{allocation.symbol}</span>
                      <span className="text-sm text-muted-foreground">{allocation.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm">
                        {allocation.currentPercentage}% / {allocation.targetPercentage}%
                      </span>
                      <span className={`text-sm font-medium ${getDeviationColor(allocation.deviation)}`}>
                        {allocation.deviation > 0 ? '+' : ''}{allocation.deviation}%
                      </span>
                    </div>
                  </div>
                  <Progress 
                    value={allocation.currentPercentage} 
                    max={100}
                    className="h-2"
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>${allocation.currentValue.toLocaleString()}</span>
                    <span>Target: <Target className="h-3 w-3 inline" /> {allocation.targetPercentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Target Allocation Editor */}
      <Card>
        <CardHeader>
          <CardTitle>Update Target Allocation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {allocations.map((allocation) => (
              <div key={allocation.symbol}>
                <Label htmlFor={`target-${allocation.symbol}`}>
                  {allocation.symbol} Target %
                </Label>
                <Input
                  id={`target-${allocation.symbol}`}
                  type="number"
                  placeholder={allocation.targetPercentage.toString()}
                  value={newTargetPercentages[allocation.symbol] || ''}
                  onChange={(e) => handleTargetChange(allocation.symbol, e.target.value)}
                  min="0"
                  max="100"
                />
              </div>
            ))}
          </div>
          <Button onClick={updateTargets} className="w-full">
            Update Targets
          </Button>
        </CardContent>
      </Card>

      {/* Rebalancing Rules */}
      <Card>
        <CardHeader>
          <CardTitle>Automatic Rebalancing Rules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {rebalanceRules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-medium">{rule.name}</div>
                <div className="text-sm text-muted-foreground">
                  Rebalance when deviation exceeds {rule.threshold}% - {rule.frequency}
                </div>
                <div className="text-xs text-muted-foreground">
                  Last rebalance: {rule.lastRebalance.toLocaleDateString()}
                </div>
              </div>
              <Switch
                checked={rule.isActive}
                onCheckedChange={() => toggleRule(rule.id)}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Manual Rebalance */}
      {needsRebalancing && (
        <Card>
          <CardHeader>
            <CardTitle className="text-warning">Rebalancing Recommended</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Your portfolio has deviated from target allocation by more than 5%. 
              Consider rebalancing to maintain your desired risk profile.
            </p>
            <Button onClick={executeRebalance} className="w-full">
              Execute Rebalance Now
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};