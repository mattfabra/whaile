import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useLiquidityMining } from '@/hooks/useLiquidityMining';
import { Skeleton } from '@/components/ui/skeleton';
import { Zap, Lock, Clock, TrendingUp, Award } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export const BoostManager = () => {
  const { boosts, loading, applyTimeLockBoost } = useLiquidityMining();
  const [selectedLockPeriod, setSelectedLockPeriod] = useState('90');
  const [showDialog, setShowDialog] = useState(false);

  const activeBoosts = boosts.filter(b => b.isActive);
  const expiredBoosts = boosts.filter(b => !b.isActive);

  const lockPeriods = [
    { days: 30, multiplier: 1.1, bonus: '10%' },
    { days: 90, multiplier: 1.25, bonus: '25%' },
    { days: 180, multiplier: 1.5, bonus: '50%' },
    { days: 365, multiplier: 2.0, bonus: '100%' }
  ];

  const handleApplyBoost = async () => {
    setShowDialog(false);
    await applyTimeLockBoost(parseInt(selectedLockPeriod));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Active Boosts Summary */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-purple-500" />
                Active Boosts
              </CardTitle>
              <CardDescription>
                Increase your mining rewards with boosts
              </CardDescription>
            </div>
            <Dialog open={showDialog} onOpenChange={setShowDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Lock className="w-4 h-4 mr-2" />
                  Apply Time Lock
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Apply Time Lock Boost</DialogTitle>
                  <DialogDescription>
                    Lock your liquidity for a period to earn bonus rewards
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <RadioGroup value={selectedLockPeriod} onValueChange={setSelectedLockPeriod}>
                    {lockPeriods.map((period) => (
                      <div
                        key={period.days}
                        className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent cursor-pointer"
                      >
                        <RadioGroupItem value={period.days.toString()} id={`period-${period.days}`} />
                        <Label htmlFor={`period-${period.days}`} className="flex-1 cursor-pointer">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-semibold">{period.days} Days</div>
                              <div className="text-sm text-muted-foreground">
                                {period.multiplier}x multiplier
                              </div>
                            </div>
                            <Badge variant="default" className="bg-purple-500">
                              +{period.bonus}
                            </Badge>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                  <div className="text-sm text-muted-foreground">
                    Note: Your liquidity will be locked for the selected period. You won't be able to withdraw until the lock expires.
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleApplyBoost} className="flex-1">
                      Apply Boost
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {activeBoosts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Zap className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No active boosts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeBoosts.map((boost) => (
                <div
                  key={boost.id}
                  className="flex items-center justify-between p-4 border rounded-lg bg-purple-500/10"
                >
                  <div className="flex items-center gap-3">
                    {boost.boostType === 'time_lock' && <Lock className="w-5 h-5 text-purple-500" />}
                    {boost.boostType === 'large_stake' && <TrendingUp className="w-5 h-5 text-purple-500" />}
                    {boost.boostType === 'early_bird' && <Award className="w-5 h-5 text-purple-500" />}
                    {boost.boostType === 'loyalty' && <Clock className="w-5 h-5 text-purple-500" />}
                    <div>
                      <div className="font-semibold capitalize">
                        {boost.boostType.replace('_', ' ')} Boost
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {boost.endDate ? (
                          <>Expires {formatDistanceToNow(boost.endDate, { addSuffix: true })}</>
                        ) : (
                          'Permanent'
                        )}
                      </div>
                    </div>
                  </div>
                  <Badge variant="default" className="bg-purple-500">
                    {boost.multiplier.toFixed(2)}x
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Boost Information */}
      <Card>
        <CardHeader>
          <CardTitle>How Boosts Work</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex gap-3">
              <Lock className="w-5 h-5 text-purple-500 mt-0.5" />
              <div>
                <h4 className="font-semibold">Time Lock Boost</h4>
                <p className="text-sm text-muted-foreground">
                  Lock your liquidity for a fixed period to earn up to 2x rewards
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <TrendingUp className="w-5 h-5 text-purple-500 mt-0.5" />
              <div>
                <h4 className="font-semibold">Large Stake Boost</h4>
                <p className="text-sm text-muted-foreground">
                  Automatically earned when staking significant amounts
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Award className="w-5 h-5 text-purple-500 mt-0.5" />
              <div>
                <h4 className="font-semibold">Early Bird Boost</h4>
                <p className="text-sm text-muted-foreground">
                  Special boost for early liquidity providers
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock className="w-5 h-5 text-purple-500 mt-0.5" />
              <div>
                <h4 className="font-semibold">Loyalty Boost</h4>
                <p className="text-sm text-muted-foreground">
                  Earn more rewards the longer you provide liquidity
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Expired Boosts */}
      {expiredBoosts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Expired Boosts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {expiredBoosts.map((boost) => (
              <div
                key={boost.id}
                className="flex items-center justify-between p-4 border rounded-lg opacity-50"
              >
                <div>
                  <div className="font-semibold capitalize">
                    {boost.boostType.replace('_', ' ')} Boost
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Expired {boost.endDate && formatDistanceToNow(boost.endDate, { addSuffix: true })}
                  </div>
                </div>
                <Badge variant="outline">{boost.multiplier.toFixed(2)}x</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
