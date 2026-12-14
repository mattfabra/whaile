import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, TrendingUp, Pause, Play, Settings } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface DCAStrategy {
  id: string;
  crypto: string;
  amount: number;
  frequency: 'daily' | 'weekly' | 'monthly';
  nextExecution: Date;
  totalInvested: number;
  totalTokens: number;
  averagePrice: number;
  isActive: boolean;
}

export const DCAManager: React.FC = () => {
  const [strategies, setStrategies] = useState<DCAStrategy[]>([
    {
      id: '1',
      crypto: 'BTC',
      amount: 100,
      frequency: 'weekly',
      nextExecution: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      totalInvested: 2400,
      totalTokens: 0.05234,
      averagePrice: 45876,
      isActive: true
    },
    {
      id: '2',
      crypto: 'ETH',
      amount: 50,
      frequency: 'weekly',
      nextExecution: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      totalInvested: 1200,
      totalTokens: 0.4123,
      averagePrice: 2912,
      isActive: true
    }
  ]);

  const [newStrategy, setNewStrategy] = useState<{
    crypto: string;
    amount: string;
    frequency: 'daily' | 'weekly' | 'monthly';
  }>({
    crypto: '',
    amount: '',
    frequency: 'weekly'
  });

  const { toast } = useToast();

  const handleCreateStrategy = () => {
    if (!newStrategy.crypto || !newStrategy.amount) return;

    const strategy: DCAStrategy = {
      id: Date.now().toString(),
      crypto: newStrategy.crypto,
      amount: parseFloat(newStrategy.amount),
      frequency: newStrategy.frequency,
      nextExecution: new Date(Date.now() + (newStrategy.frequency === 'daily' ? 1 : (newStrategy.frequency === 'weekly' ? 7 : 30)) * 24 * 60 * 60 * 1000),
      totalInvested: 0,
      totalTokens: 0,
      averagePrice: 0,
      isActive: true
    };

    setStrategies([...strategies, strategy]);
    setNewStrategy({ crypto: '', amount: '', frequency: 'weekly' });

    toast({
      title: "DCA Strategy Created",
      description: `Auto-investing $${strategy.amount} in ${strategy.crypto} ${strategy.frequency}`,
    });
  };

  const toggleStrategy = (id: string) => {
    setStrategies(strategies.map(s => 
      s.id === id ? { ...s, isActive: !s.isActive } : s
    ));
  };

  const getFrequencyColor = (frequency: string) => {
    switch (frequency) {
      case 'daily': return 'bg-success';
      case 'weekly': return 'bg-primary';
      case 'monthly': return 'bg-primary';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Create New Strategy */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Create DCA Strategy
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="crypto">Cryptocurrency</Label>
              <Select value={newStrategy.crypto} onValueChange={(value) => setNewStrategy({...newStrategy, crypto: value})}>
                <SelectTrigger>
                  <SelectValue placeholder="Select crypto" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BTC">Bitcoin (BTC)</SelectItem>
                  <SelectItem value="ETH">Ethereum (ETH)</SelectItem>
                  <SelectItem value="ADA">Cardano (ADA)</SelectItem>
                  <SelectItem value="DOT">Polkadot (DOT)</SelectItem>
                  <SelectItem value="SOL">Solana (SOL)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="amount">Amount (USD)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="100"
                value={newStrategy.amount}
                onChange={(e) => setNewStrategy({...newStrategy, amount: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="frequency">Frequency</Label>
              <Select value={newStrategy.frequency} onValueChange={(value: any) => setNewStrategy({...newStrategy, frequency: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-end">
              <Button onClick={handleCreateStrategy} className="w-full">
                Create Strategy
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Active Strategies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {strategies.map((strategy) => (
          <Card key={strategy.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CardTitle className="text-lg">{strategy.crypto} DCA</CardTitle>
                  <Badge 
                    className={`${getFrequencyColor(strategy.frequency)} text-white`}
                  >
                    {strategy.frequency}
                  </Badge>
                </div>
                <Switch
                  checked={strategy.isActive}
                  onCheckedChange={() => toggleStrategy(strategy.id)}
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-muted-foreground">Investment Amount</div>
                  <div className="font-medium">${strategy.amount}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Next Purchase</div>
                  <div className="font-medium flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {strategy.nextExecution.toLocaleDateString()}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground">Total Invested</div>
                  <div className="font-medium text-success">${strategy.totalInvested}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Tokens Acquired</div>
                  <div className="font-medium">{strategy.totalTokens.toFixed(6)}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Average Price</div>
                  <div className="font-medium">${strategy.averagePrice.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-muted-foreground">Status</div>
                  <div className="flex items-center gap-1">
                    {strategy.isActive ? (
                      <>
                        <Play className="h-3 w-3 text-success" />
                        <span className="text-success text-sm">Active</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3 w-3 text-warning" />
                        <span className="text-warning text-sm">Paused</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Settings className="h-4 w-4 mr-1" />
                  Configure
                </Button>
                <Button 
                  variant={strategy.isActive ? "destructive" : "default"} 
                  size="sm" 
                  className="flex-1"
                  onClick={() => toggleStrategy(strategy.id)}
                >
                  {strategy.isActive ? (
                    <>
                      <Pause className="h-4 w-4 mr-1" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-1" />
                      Resume
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};