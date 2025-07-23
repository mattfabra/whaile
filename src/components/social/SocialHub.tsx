import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Users, Trophy, Share2, Star, MessageCircle, Heart, TrendingUp, Gift, Crown } from "lucide-react";

interface Competition {
  id: string;
  title: string;
  description: string;
  prize: number;
  participants: number;
  endDate: string;
  category: string;
  status: 'active' | 'upcoming' | 'ended';
}

interface SharedPortfolio {
  id: string;
  username: string;
  title: string;
  description: string;
  performance: number;
  followers: number;
  assets: string[];
  visibility: 'public' | 'followers' | 'private';
  likes: number;
  comments: number;
}

interface InvestmentFund {
  id: string;
  name: string;
  description: string;
  totalValue: number;
  participants: number;
  performanceYTD: number;
  minimumInvestment: number;
  category: string;
  riskLevel: 'low' | 'medium' | 'high';
}

export const SocialHub: React.FC = () => {
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [sharedPortfolios, setSharedPortfolios] = useState<SharedPortfolio[]>([]);
  const [investmentFunds, setInvestmentFunds] = useState<InvestmentFund[]>([]);
  const [shareForm, setShareForm] = useState({
    title: '',
    description: '',
    visibility: 'public'
  });

  const { toast } = useToast();

  useEffect(() => {
    loadSocialData();
  }, []);

  const loadSocialData = () => {
    // Mock data for competitions
    setCompetitions([
      {
        id: 'comp-1',
        title: 'Q1 Trading Championship',
        description: 'Compete for the highest returns in Q1 2025',
        prize: 50000,
        participants: 1247,
        endDate: '2025-03-31',
        category: 'Trading',
        status: 'active'
      },
      {
        id: 'comp-2',
        title: 'DeFi Yield Masters',
        description: 'Best yield farming strategies competition',
        prize: 25000,
        participants: 892,
        endDate: '2025-02-15',
        category: 'DeFi',
        status: 'active'
      },
      {
        id: 'comp-3',
        title: 'AI Trading Bot Challenge',
        description: 'Build the best AI trading algorithm',
        prize: 75000,
        participants: 0,
        endDate: '2025-04-30',
        category: 'AI',
        status: 'upcoming'
      }
    ]);

    // Mock data for shared portfolios
    setSharedPortfolios([
      {
        id: 'port-1',
        username: 'CryptoSage',
        title: 'Conservative Growth Strategy',
        description: 'Focus on established coins with steady growth potential',
        performance: 34.5,
        followers: 2400,
        assets: ['BTC', 'ETH', 'USDC'],
        visibility: 'public',
        likes: 156,
        comments: 23
      },
      {
        id: 'port-2',
        username: 'DeFiNinja',
        title: 'High Yield DeFi Portfolio',
        description: 'Maximizing yields through strategic DeFi positions',
        performance: 67.2,
        followers: 1850,
        assets: ['AAVE', 'UNI', 'COMP', 'CRV'],
        visibility: 'public',
        likes: 298,
        comments: 45
      },
      {
        id: 'port-3',
        username: 'AltcoinHunter',
        title: 'Emerging Altcoin Picks',
        description: 'Early-stage altcoins with massive potential',
        performance: 125.8,
        followers: 3200,
        assets: ['SOL', 'AVAX', 'MATIC', 'LINK'],
        visibility: 'public',
        likes: 421,
        comments: 67
      }
    ]);

    // Mock data for investment funds
    setInvestmentFunds([
      {
        id: 'fund-1',
        name: 'Community Growth Fund',
        description: 'Diversified growth-focused cryptocurrency fund',
        totalValue: 2500000,
        participants: 456,
        performanceYTD: 42.3,
        minimumInvestment: 100,
        category: 'Growth',
        riskLevel: 'medium'
      },
      {
        id: 'fund-2',
        name: 'DeFi Yield Collective',
        description: 'Community-managed DeFi yield farming strategies',
        totalValue: 1800000,
        participants: 320,
        performanceYTD: 58.7,
        minimumInvestment: 250,
        category: 'DeFi',
        riskLevel: 'high'
      },
      {
        id: 'fund-3',
        name: 'Stable Income Pool',
        description: 'Low-risk strategies focused on stable returns',
        totalValue: 5200000,
        participants: 1240,
        performanceYTD: 18.5,
        minimumInvestment: 50,
        category: 'Conservative',
        riskLevel: 'low'
      }
    ]);
  };

  const sharePortfolio = () => {
    if (!shareForm.title || !shareForm.description) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Portfolio Shared",
      description: "Your portfolio has been shared with the community",
    });

    setShareForm({ title: '', description: '', visibility: 'public' });
  };

  const joinCompetition = (competitionId: string) => {
    toast({
      title: "Joined Competition",
      description: "You've successfully joined the competition!",
    });
  };

  const joinFund = (fundId: string) => {
    toast({
      title: "Investment Submitted",
      description: "Your investment request has been submitted for review",
    });
  };

  const likePortfolio = (portfolioId: string) => {
    setSharedPortfolios(prev => 
      prev.map(p => 
        p.id === portfolioId 
          ? { ...p, likes: p.likes + 1 }
          : p
      )
    );
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Social Trading Hub
          </CardTitle>
          <CardDescription>
            Connect, compete, and collaborate with the trading community
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="competitions" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="competitions">Competitions</TabsTrigger>
              <TabsTrigger value="portfolios">Portfolios</TabsTrigger>
              <TabsTrigger value="funds">Investment Funds</TabsTrigger>
              <TabsTrigger value="share">Share Portfolio</TabsTrigger>
            </TabsList>

            <TabsContent value="competitions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Trophy className="h-5 w-5" />
                    Trading Competitions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {competitions.map(comp => (
                      <div key={comp.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              {comp.title}
                              <Badge variant={comp.status === 'active' ? 'default' : 
                                           comp.status === 'upcoming' ? 'secondary' : 'outline'}>
                                {comp.status}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {comp.description}
                            </div>
                          </div>
                          <Button 
                            size="sm"
                            onClick={() => joinCompetition(comp.id)}
                            disabled={comp.status !== 'active'}
                          >
                            {comp.status === 'active' ? 'Join' : 
                             comp.status === 'upcoming' ? 'Notify Me' : 'Ended'}
                          </Button>
                        </div>

                        <div className="grid grid-cols-4 gap-4 text-sm">
                          <div>
                            <div className="text-muted-foreground">Prize Pool</div>
                            <div className="font-medium text-green-600">${comp.prize.toLocaleString()}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Participants</div>
                            <div className="font-medium">{comp.participants.toLocaleString()}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Category</div>
                            <Badge variant="outline">{comp.category}</Badge>
                          </div>
                          <div>
                            <div className="text-muted-foreground">End Date</div>
                            <div className="font-medium">{new Date(comp.endDate).toLocaleDateString()}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="portfolios" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Share2 className="h-5 w-5" />
                    Community Portfolios
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {sharedPortfolios.map(portfolio => (
                      <div key={portfolio.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              {portfolio.title}
                              {portfolio.performance > 50 && <Crown className="h-4 w-4 text-yellow-500" />}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              by @{portfolio.username} • {portfolio.followers.toLocaleString()} followers
                            </div>
                            <div className="text-sm mt-1">{portfolio.description}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600">
                              +{portfolio.performance}%
                            </div>
                            <div className="text-sm text-muted-foreground">Performance</div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-1 mb-3">
                          {portfolio.assets.map(asset => (
                            <Badge key={asset} variant="secondary" className="text-xs">
                              {asset}
                            </Badge>
                          ))}
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <button 
                              className="flex items-center gap-1 hover:text-primary transition-colors"
                              onClick={() => likePortfolio(portfolio.id)}
                            >
                              <Heart className="h-4 w-4" />
                              {portfolio.likes}
                            </button>
                            <div className="flex items-center gap-1">
                              <MessageCircle className="h-4 w-4" />
                              {portfolio.comments}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline">
                              <Star className="h-4 w-4 mr-1" />
                              Follow
                            </Button>
                            <Button size="sm">
                              Copy Strategy
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="funds" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Community Investment Funds
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {investmentFunds.map(fund => (
                      <div key={fund.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="font-medium">{fund.name}</div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {fund.description}
                            </div>
                          </div>
                          <Button 
                            size="sm"
                            onClick={() => joinFund(fund.id)}
                          >
                            Invest
                          </Button>
                        </div>

                        <div className="grid grid-cols-3 gap-4 mb-3 text-sm">
                          <div>
                            <div className="text-muted-foreground">Total Value</div>
                            <div className="font-medium">${(fund.totalValue / 1000000).toFixed(1)}M</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Participants</div>
                            <div className="font-medium">{fund.participants.toLocaleString()}</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">YTD Performance</div>
                            <div className="font-medium text-green-600">+{fund.performanceYTD}%</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Badge variant="outline">{fund.category}</Badge>
                            <Badge variant={
                              fund.riskLevel === 'low' ? 'secondary' : 
                              fund.riskLevel === 'medium' ? 'default' : 'destructive'
                            }>
                              {fund.riskLevel} risk
                            </Badge>
                          </div>
                          <div className="text-sm text-muted-foreground">
                            Min: ${fund.minimumInvestment}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="share" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Gift className="h-5 w-5" />
                    Share Your Portfolio
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Portfolio Title</Label>
                    <Input
                      placeholder="e.g., My DeFi Yield Strategy"
                      value={shareForm.title}
                      onChange={(e) => setShareForm(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea
                      placeholder="Describe your investment strategy, goals, and methodology..."
                      value={shareForm.description}
                      onChange={(e) => setShareForm(prev => ({ ...prev, description: e.target.value }))}
                      rows={4}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Visibility</Label>
                    <div className="flex gap-2">
                      {[
                        { value: 'public', label: 'Public', desc: 'Visible to everyone' },
                        { value: 'followers', label: 'Followers Only', desc: 'Only your followers can see' },
                        { value: 'private', label: 'Private', desc: 'Only you can see' }
                      ].map(option => (
                        <Button
                          key={option.value}
                          variant={shareForm.visibility === option.value ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setShareForm(prev => ({ ...prev, visibility: option.value }))}
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <Card className="bg-muted/50">
                    <CardContent className="pt-4">
                      <h4 className="font-medium mb-2">Portfolio Preview</h4>
                      <div className="text-sm space-y-1 text-muted-foreground">
                        <div>• Current portfolio value and performance will be included</div>
                        <div>• Asset allocation breakdown will be shown</div>
                        <div>• Historical performance chart will be generated</div>
                        <div>• Trading activity summary will be displayed</div>
                      </div>
                    </CardContent>
                  </Card>

                  <Button onClick={sharePortfolio} className="w-full">
                    <Share2 className="h-4 w-4 mr-2" />
                    Share Portfolio
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};