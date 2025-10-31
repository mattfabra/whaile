export interface LeaderboardEntry {
  userId: string;
  username: string;
  avatarUrl?: string;
  rank: number;
  score: number;
  totalPnL: number;
  totalTrades: number;
  winRate: number;
  streak: number;
}

class LeaderboardService {
  async getTopTraders(limit: number = 10): Promise<LeaderboardEntry[]> {
    // Mock data
    return Array.from({ length: limit }, (_, i) => ({
      userId: `user${i}`,
      username: `Trader${i + 1}`,
      rank: i + 1,
      score: 10000 - i * 500,
      totalPnL: 50000 - i * 2000,
      totalTrades: 100 - i * 5,
      winRate: 0.75 - i * 0.02,
      streak: 10 - i
    }));
  }
}

export const leaderboardService = new LeaderboardService();
