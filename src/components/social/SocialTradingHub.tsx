import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, MessageCircle, Share, Users, Trophy, TrendingUp, User } from 'lucide-react';
import { SocialTrading, TraderProfile, TradingActivity, LeaderboardEntry } from '@/services/social/socialTrading';

export const SocialTradingHub = () => {
  const [feed, setFeed] = useState<TradingActivity[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [topTraders, setTopTraders] = useState<TraderProfile[]>([]);
  const [posts, setPosts] = useState<any[]>([]);

  useEffect(() => {
    setFeed(SocialTrading.getFeed());
    setLeaderboard(SocialTrading.getTopTraders());
    setPosts(SocialTrading.getTradingPosts());
    
    // Load top traders
    const traders = SocialTrading.getTopTraders().map(entry => 
      SocialTrading.getTraderProfile(entry.traderId)
    ).filter(Boolean) as TraderProfile[];
    setTopTraders(traders);
  }, []);

  const handleLikeActivity = (activityId: string) => {
    SocialTrading.likeActivity(activityId);
    setFeed(SocialTrading.getFeed());
  };

  const handleFollowTrader = (traderId: string) => {
    const trader = topTraders.find(t => t.id === traderId);
    if (trader) {
      if (trader.isFollowing) {
        SocialTrading.unfollowTrader(traderId);
      } else {
        SocialTrading.followTrader(traderId);
      }
      
      // Update local state
      setTopTraders(prev => prev.map(t => 
        t.id === traderId 
          ? { ...t, isFollowing: !t.isFollowing, followers: t.followers + (t.isFollowing ? -1 : 1) }
          : t
      ));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Users className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Social Trading Hub</h2>
      </div>

      <Tabs defaultValue="feed" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="feed">Live Feed</TabsTrigger>
          <TabsTrigger value="leaderboard">Leaderboard</TabsTrigger>
          <TabsTrigger value="traders">Top Traders</TabsTrigger>
          <TabsTrigger value="posts">Trading Posts</TabsTrigger>
        </TabsList>

        <TabsContent value="feed" className="space-y-4">
          {feed.map((activity) => (
            <Card key={activity.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarImage src={activity.avatar} />
                      <AvatarFallback>{activity.traderName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{activity.traderName}</p>
                      <p className="text-xs text-muted-foreground">
                        {activity.timestamp.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant={activity.action === 'buy' ? 'default' : 'outline'}>
                    {activity.action.toUpperCase()}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-3">
                  <p className="text-lg font-semibold">
                    {activity.action === 'swap' ? 
                      `${activity.fromAsset} ${activity.toAsset}` :
                      activity.toAsset
                    }
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Amount: {activity.amount} @ ${activity.price}
                  </p>
                  {activity.reasoning && (
                    <p className="text-sm mt-2 p-2 bg-muted rounded">{activity.reasoning}</p>
                  )}
                </div>
                
                <div className="flex items-center gap-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleLikeActivity(activity.id)}
                    className={activity.isLiked ? 'text-destructive' : ''}
                  >
                    <Heart className={`h-4 w-4 mr-1 ${activity.isLiked ? 'fill-current' : ''}`} />
                    {activity.likes}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <MessageCircle className="h-4 w-4 mr-1" />
                    {activity.comments}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share className="h-4 w-4 mr-1" />
                    Share
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="leaderboard" className="space-y-4">
          <div className="space-y-3">
            {leaderboard.map((entry) => (
              <Card key={entry.traderId}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold ${
                          entry.rank === 1 ? 'bg-warning' :
                          entry.rank === 2 ? 'bg-gray-400' :
                          entry.rank === 3 ? 'bg-warning' : 'bg-muted'
                        }`}>
                          {entry.rank <= 3 ? <Trophy className="h-4 w-4" /> : entry.rank}
                        </div>
                        <div>
                          <p className="font-semibold">{entry.username}</p>
                          <p className="text-xs text-muted-foreground">{entry.performance.followers} followers</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-bold text-success">+{entry.performance.return}%</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.performance.trades} trades | {entry.performance.winRate}% wins
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="traders" className="space-y-4">
          <div className="grid gap-4">
            {topTraders.map((trader) => (
              <Card key={trader.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={trader.avatar} />
                        <AvatarFallback>{trader.username[0]}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">{trader.username}</p>
                          {trader.verified && <Badge variant="secondary">Verified</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {trader.followers} followers • {trader.following} following
                        </p>
                      </div>
                    </div>
                    <Button
                      variant={trader.isFollowing ? "outline" : "default"}
                      onClick={() => handleFollowTrader(trader.id)}
                    >
                      {trader.isFollowing ? "Unfollow" : "Follow"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{trader.bio}</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Return</p>
                      <p className="font-semibold text-success">+{trader.totalReturn}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Win Rate</p>
                      <p className="font-semibold">{trader.winRate}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Return</p>
                      <p className="font-semibold">+{trader.monthlyReturn}%</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Risk Score</p>
                      <p className="font-semibold">{trader.riskScore}/100</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {trader.tradingStyle.map((style, index) => (
                      <Badge key={index} variant="outline">{style}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="posts" className="space-y-4">
          {posts.map((post) => (
            <Card key={post.id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={post.author.avatar} />
                    <AvatarFallback>{post.author.username[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{post.author.username}</p>
                      {post.author.verified && <Badge variant="secondary">Verified</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {post.timestamp.toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="mb-3">{post.content}</p>
                
                {post.prediction && (
                  <div className="p-3 bg-muted rounded-lg mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="h-4 w-4" />
                      <span className="font-semibold">Market Prediction</span>
                    </div>
                    <p className="text-sm">
                      <strong>{post.prediction.asset}</strong> - {post.prediction.direction} to ${post.prediction.target} 
                      in {post.prediction.timeframe}
                    </p>
                  </div>
                )}

                <div className="flex items-center gap-2 mb-3">
                  {post.assets.map((asset, index) => (
                    <Badge key={index} variant="outline">{asset}</Badge>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="sm" className={post.isLiked ? 'text-destructive' : ''}>
                    <Heart className={`h-4 w-4 mr-1 ${post.isLiked ? 'fill-current' : ''}`} />
                    {post.likes}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <MessageCircle className="h-4 w-4 mr-1" />
                    {post.comments}
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Share className="h-4 w-4 mr-1" />
                    {post.shares}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
};