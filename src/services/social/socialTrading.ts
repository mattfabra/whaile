export interface TraderProfile {
  id: string;
  username: string;
  avatar: string;
  verified: boolean;
  followers: number;
  following: number;
  totalTrades: number;
  winRate: number;
  totalReturn: number;
  monthlyReturn: number;
  riskScore: number;
  tradingStyle: string[];
  bio: string;
  joinedAt: Date;
  isFollowing?: boolean;
}

export interface TradingActivity {
  id: string;
  traderId: string;
  traderName: string;
  avatar: string;
  action: 'buy' | 'sell' | 'swap';
  fromAsset?: string;
  toAsset: string;
  amount: number;
  price: number;
  timestamp: Date;
  reasoning?: string;
  likes: number;
  comments: number;
  isLiked?: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  traderId: string;
  username: string;
  avatar: string;
  performance: {
    period: '24h' | '7d' | '30d' | 'all';
    return: number;
    trades: number;
    winRate: number;
    followers: number;
  };
  badge?: string;
}

export interface TradingPost {
  id: string;
  author: {
    id: string;
    username: string;
    avatar: string;
    verified: boolean;
  };
  content: string;
  assets: string[];
  prediction?: {
    asset: string;
    direction: 'bullish' | 'bearish';
    target: number;
    timeframe: string;
  };
  timestamp: Date;
  likes: number;
  comments: number;
  shares: number;
  isLiked?: boolean;
}

export class SocialTrading {
  private static activities: TradingActivity[] = [
    {
      id: 'activity-1',
      traderId: 'trader-1',
      traderName: 'CryptoTrader_Pro',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader1',
      action: 'buy',
      toAsset: 'ETH',
      amount: 5.2,
      price: 2850,
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      reasoning: 'Strong technical breakout with high volume confirmation',
      likes: 34,
      comments: 12,
      isLiked: false
    },
    {
      id: 'activity-2',
      traderId: 'trader-2',
      traderName: 'DeFi_Master',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader2',
      action: 'swap',
      fromAsset: 'BTC',
      toAsset: 'SOL',
      amount: 0.5,
      price: 95,
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      reasoning: 'Rotating from BTC to SOL for ecosystem growth exposure',
      likes: 28,
      comments: 8,
      isLiked: true
    }
  ];

  private static topTraders: TraderProfile[] = [
    {
      id: 'trader-1',
      username: 'CryptoTrader_Pro',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader1',
      verified: true,
      followers: 12400,
      following: 89,
      totalTrades: 1250,
      winRate: 72.5,
      totalReturn: 245.8,
      monthlyReturn: 18.4,
      riskScore: 65,
      tradingStyle: ['Swing Trading', 'DeFi', 'Technical Analysis'],
      bio: 'Professional crypto trader with 5+ years experience. Focus on risk management and consistent returns.',
      joinedAt: new Date('2020-03-15'),
      isFollowing: false
    },
    {
      id: 'trader-2',
      username: 'DeFi_Master',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader2',
      verified: true,
      followers: 8900,
      following: 156,
      totalTrades: 890,
      winRate: 68.2,
      totalReturn: 198.6,
      monthlyReturn: 15.7,
      riskScore: 78,
      tradingStyle: ['DeFi', 'Yield Farming', 'Liquidity Mining'],
      bio: 'DeFi specialist focused on yield optimization and protocol analysis.',
      joinedAt: new Date('2021-01-10'),
      isFollowing: true
    }
  ];

  static getFeed(limit: number = 20): TradingActivity[] {
    return this.activities.slice(0, limit);
  }

  static getTopTraders(period: '24h' | '7d' | '30d' | 'all' = '30d'): LeaderboardEntry[] {
    return this.topTraders.map((trader, index) => ({
      rank: index + 1,
      traderId: trader.id,
      username: trader.username,
      avatar: trader.avatar,
      performance: {
        period,
        return: trader.monthlyReturn,
        trades: trader.totalTrades,
        winRate: trader.winRate,
        followers: trader.followers
      },
      badge: index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : undefined
    }));
  }

  static getTraderProfile(traderId: string): TraderProfile | null {
    return this.topTraders.find(trader => trader.id === traderId) || null;
  }

  static followTrader(traderId: string): boolean {
    const trader = this.topTraders.find(t => t.id === traderId);
    if (trader) {
      trader.isFollowing = true;
      trader.followers += 1;
      return true;
    }
    return false;
  }

  static unfollowTrader(traderId: string): boolean {
    const trader = this.topTraders.find(t => t.id === traderId);
    if (trader) {
      trader.isFollowing = false;
      trader.followers -= 1;
      return true;
    }
    return false;
  }

  static likeActivity(activityId: string): boolean {
    const activity = this.activities.find(a => a.id === activityId);
    if (activity) {
      if (activity.isLiked) {
        activity.likes -= 1;
        activity.isLiked = false;
      } else {
        activity.likes += 1;
        activity.isLiked = true;
      }
      return true;
    }
    return false;
  }

  static getTradingPosts(): TradingPost[] {
    return [
      {
        id: 'post-1',
        author: {
          id: 'trader-1',
          username: 'CryptoTrader_Pro',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader1',
          verified: true
        },
        content: 'Seeing strong accumulation patterns in ETH. The 2800 support has held well and we\'re seeing institutional buying. Target: 3200 by end of month.',
        assets: ['ETH'],
        prediction: {
          asset: 'ETH',
          direction: 'bullish',
          target: 3200,
          timeframe: '30 days'
        },
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
        likes: 127,
        comments: 43,
        shares: 28,
        isLiked: false
      },
      {
        id: 'post-2',
        author: {
          id: 'trader-2',
          username: 'DeFi_Master',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=trader2',
          verified: true
        },
        content: 'New DeFi protocol launching with 200% APY on stablecoins. Did my research - solid team, audited contracts. Going to ape in with 10% of portfolio.',
        assets: ['USDC', 'DAI'],
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000),
        likes: 89,
        comments: 34,
        shares: 15,
        isLiked: true
      }
    ];
  }

  static shareStrategy(strategyName: string, description: string, assets: string[]): string {
    // Create a new strategy post
    const post: TradingPost = {
      id: `post-${Date.now()}`,
      author: {
        id: 'current-user',
        username: 'You',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=currentuser',
        verified: false
      },
      content: `Sharing my ${strategyName} strategy: ${description}`,
      assets,
      timestamp: new Date(),
      likes: 0,
      comments: 0,
      shares: 0,
      isLiked: false
    };
    
    return post.id;
  }
}