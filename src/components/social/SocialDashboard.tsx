import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trophy, TrendingUp, Users, Gift } from 'lucide-react';
import { leaderboardService, type LeaderboardEntry } from '@/services/social/leaderboardService';

const SocialDashboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    const data = await leaderboardService.getTopTraders(10);
    setLeaderboard(data);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold">Social Trading</h2>
        <p className="text-muted-foreground">Connect, compete, and copy successful traders</p>
      </div>

      <Tabs defaultValue="leaderboard" className="space-y-4">
        <TabsList>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="copy">Copy Trading</TabsTrigger>
          <TabsTrigger value="referral">Referral</TabsTrigger>
        </TabsList>

        <TabsContent value="leaderboard" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                Top Traders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {leaderboard.map((entry) => (
                  <div key={entry.userId} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="text-2xl font-bold text-muted-foreground">
                        #{entry.rank}
                      </div>
                      <div>
                        <h4 className="font-semibold">{entry.username}</h4>
                        <p className="text-sm text-muted-foreground">
                          {entry.totalTrades} trades · {(entry.winRate * 100).toFixed(1)}% win rate
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-green-500">
                        +${entry.totalPnL.toLocaleString()}
                      </div>
                      <Badge variant="outline">{entry.streak} streak</Badge>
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
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Copy Trading
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                Automatically copy trades from successful traders
              </p>
              <Button className="w-full">
                <Users className="mr-2 h-4 w-4" />
                Browse Traders to Copy
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="referral" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5" />
                Referral Program
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-primary/10 rounded-lg">
                <p className="font-mono text-sm">YOUR-REFERRAL-CODE</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Share your code and earn 10% of your referrals trading fees
              </p>
              <Button className="w-full">Copy Referral Link</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SocialDashboard;
