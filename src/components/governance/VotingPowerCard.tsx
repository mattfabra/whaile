import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Users, UserCheck } from 'lucide-react';
import { VotingPower } from '@/hooks/useGovernance';

interface VotingPowerCardProps {
  votingPower: VotingPower;
  onDelegate: (delegatee: string) => Promise<void>;
}

export const VotingPowerCard: React.FC<VotingPowerCardProps> = ({
  votingPower,
  onDelegate
}) => {
  const [delegateAddress, setDelegateAddress] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDelegate = async () => {
    if (!delegateAddress.trim()) return;
    
    setLoading(true);
    try {
      await onDelegate(delegateAddress);
      setDelegateAddress('');
    } catch (error) {
      console.error('Failed to delegate:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (value: string) => {
    const num = Number(value);
    return num.toLocaleString();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Your Voting Power
        </CardTitle>
        <CardDescription>
          Manage your governance tokens and voting delegation
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Token Balance</p>
            <p className="text-2xl font-bold">{formatNumber(votingPower.balance)}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">Voting Power</p>
            <p className="text-2xl font-bold">{formatNumber(votingPower.votes)}</p>
          </div>
        </div>

        {votingPower.delegatedTo && (
          <div className="p-3 bg-muted rounded-lg flex items-center gap-2">
            <UserCheck className="h-4 w-4 text-blue-500" />
            <div className="flex-1">
              <p className="text-sm font-medium">Delegated To</p>
              <p className="text-xs text-muted-foreground">
                {votingPower.delegatedTo.slice(0, 10)}...{votingPower.delegatedTo.slice(-8)}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <Label htmlFor="delegate-address">Delegate Votes</Label>
          <div className="flex gap-2">
            <Input
              id="delegate-address"
              placeholder="0x..."
              value={delegateAddress}
              onChange={(e) => setDelegateAddress(e.target.value)}
            />
            <Button 
              onClick={handleDelegate} 
              disabled={loading || !delegateAddress.trim()}
            >
              {loading ? 'Delegating...' : 'Delegate'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Delegate your voting power to another address without transferring tokens
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
