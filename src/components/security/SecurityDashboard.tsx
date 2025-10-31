import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAdvancedSecurity } from '@/hooks/useAdvancedSecurity';
import { Shield, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { WhitelistManager } from './WhitelistManager';
import { BlacklistManager } from './BlacklistManager';
import { TransactionSimulator } from './TransactionSimulator';

export const SecurityDashboard: React.FC = () => {
  const { getWhitelist, getBlacklist, calculateSecurityScore } = useAdvancedSecurity();
  const [whitelistCount, setWhitelistCount] = useState(0);
  const [blacklistCount, setBlacklistCount] = useState(0);
  const [overallScore, setOverallScore] = useState(75);

  useEffect(() => {
    loadSecurityMetrics();
  }, []);

  const loadSecurityMetrics = () => {
    const whitelist = getWhitelist();
    const blacklist = getBlacklist();
    setWhitelistCount(whitelist.length);
    setBlacklistCount(blacklist.length);
    
    // Calculate overall security score
    let score = 50;
    score += Math.min(whitelist.length * 5, 30); // Bonus for whitelist
    score -= Math.min(blacklist.length * 2, 20); // Penalty for blacklist
    setOverallScore(Math.max(0, Math.min(100, score)));
  };

  const getScoreBadge = (score: number) => {
    if (score >= 80) {
      return <Badge className="bg-green-500">Excellent</Badge>;
    } else if (score >= 60) {
      return <Badge className="bg-yellow-500">Good</Badge>;
    } else if (score >= 40) {
      return <Badge className="bg-orange-500">Fair</Badge>;
    } else {
      return <Badge variant="destructive">Poor</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold flex items-center gap-2">
          <Shield className="h-8 w-8" />
          Security Dashboard
        </h2>
        <p className="text-muted-foreground">Advanced security features and transaction protection</p>
      </div>

      {/* Security Score Card */}
      <Card>
        <CardHeader>
          <CardTitle>Overall Security Score</CardTitle>
          <CardDescription>Your wallet's security rating</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-4">
                <span className="text-5xl font-bold">{overallScore}</span>
                <span className="text-2xl text-muted-foreground">/100</span>
              </div>
              {getScoreBadge(overallScore)}
            </div>
            <div className="grid gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span>{whitelistCount} Whitelisted Addresses</span>
              </div>
              <div className="flex items-center gap-2">
                <XCircle className="h-4 w-4 text-red-500" />
                <span>{blacklistCount} Blacklisted Addresses</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
                <span>Transaction Simulation Active</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs */}
      <Tabs defaultValue="simulator" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="simulator">Transaction Simulator</TabsTrigger>
          <TabsTrigger value="whitelist">Whitelist</TabsTrigger>
          <TabsTrigger value="blacklist">Blacklist</TabsTrigger>
        </TabsList>

        <TabsContent value="simulator">
          <TransactionSimulator />
        </TabsContent>

        <TabsContent value="whitelist">
          <WhitelistManager onUpdate={loadSecurityMetrics} />
        </TabsContent>

        <TabsContent value="blacklist">
          <BlacklistManager onUpdate={loadSecurityMetrics} />
        </TabsContent>
      </Tabs>
    </div>
  );
};
