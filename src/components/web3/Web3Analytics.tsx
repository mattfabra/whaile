import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { multiChainService, SUPPORTED_CHAINS } from "@/services/web3/multiChainService";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Activity,
  Wallet,
  BarChart3,
  PieChart as PieChartIcon,
  RefreshCw,
  Globe
} from "lucide-react";

interface PortfolioData {
  totalValue: number;
  change24h: number;
  changePercent24h: number;
  chains: Array<{
    name: string;
    value: number;
    percentage: number;
    color: string;
  }>;
  transactions: Array<{
    date: string;
    volume: number;
    value: number;
  }>;
  topTokens: Array<{
    symbol: string;
    name: string;
    value: number;
    change: number;
    chain: string;
  }>;
}

const mockData: PortfolioData = {
  totalValue: 12345.67,
  change24h: 234.56,
  changePercent24h: 1.94,
  chains: [
    { name: "Ethereum", value: 8500, percentage: 68.8, color: "#627EEA" },
    { name: "Polygon", value: 2000, percentage: 16.2, color: "#8247E5" },
    { name: "Arbitrum", value: 1200, percentage: 9.7, color: "#2D374B" },
    { name: "Optimism", value: 645.67, percentage: 5.3, color: "#FF0420" }
  ],
  transactions: [
    { date: "2024-01-01", volume: 15, value: 11500 },
    { date: "2024-01-02", volume: 8, value: 11750 },
    { date: "2024-01-03", volume: 12, value: 12100 },
    { date: "2024-01-04", volume: 20, value: 12345 },
    { date: "2024-01-05", volume: 6, value: 12200 },
    { date: "2024-01-06", volume: 18, value: 12450 },
    { date: "2024-01-07", volume: 9, value: 12346 }
  ],
  topTokens: [
    { symbol: "ETH", name: "Ethereum", value: 5600, change: 2.4, chain: "Ethereum" },
    { symbol: "MATIC", name: "Polygon", value: 1800, change: -1.2, chain: "Polygon" },
    { symbol: "ARB", name: "Arbitrum", value: 1200, change: 5.6, chain: "Arbitrum" },
    { symbol: "OP", name: "Optimism", value: 645, change: 3.1, chain: "Optimism" },
    { symbol: "USDC", name: "USD Coin", value: 2000, change: 0.1, chain: "Multi-chain" }
  ]
};

export const Web3Analytics: React.FC = () => {
  const { address, isLocked, hasWallet } = useLocalWallet();
  const isConnected = !isLocked && hasWallet;
  const account = address;
  const [data, setData] = useState<PortfolioData>(mockData);
  const [loading, setLoading] = useState(false);
  const [timeframe, setTimeframe] = useState("7d");

  const loadAnalytics = async () => {
    if (!isConnected || !account) return;
    
    setLoading(true);
    try {
      // Real analytics would aggregate data from multiple chains
      const chainBalances = await Promise.all(
        Object.entries(SUPPORTED_CHAINS).map(async ([key, chain]) => {
          try {
            const balance = await multiChainService.getBalance(account, key);
            return {
              chain: chain.name,
              balance: parseFloat(balance),
              value: parseFloat(balance) * 2000, // Mock price
              symbol: chain.nativeCurrency.symbol
            };
          } catch (error) {
            console.error(`Error fetching balance for ${chain.name}:`, error);
            return {
              chain: chain.name,
              balance: 0,
              value: 0,
              symbol: chain.nativeCurrency.symbol
            };
          }
        })
      );

      const totalValue = chainBalances.reduce((sum, chain) => sum + chain.value, 0);
      
      const updatedData = {
        ...mockData,
        totalValue,
        totalValueChange: Math.random() * 10 - 5, // Mock change
        chains: chainBalances.map((chain, index) => ({
          name: chain.chain,
          value: chain.value,
          percentage: totalValue > 0 ? (chain.value / totalValue) * 100 : 0,
          color: ['#627EEA', '#8247E5', '#28A0F0', '#F3BA2F'][index % 4]
        })).filter(chain => chain.value > 0),
        topTokens: chainBalances
          .filter(chain => chain.balance > 0)
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
          .map(chain => ({
            symbol: chain.symbol,
            name: chain.chain,
            value: chain.value,
            change: Math.random() * 20 - 10,
            chain: chain.chain
          }))
      };
      
      setData(updatedData);
    } catch (error) {
      console.error('Error loading analytics:', error);
      setData(mockData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isConnected) {
      loadAnalytics();
    }
  }, [isConnected, account, timeframe]);

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5" />
            Web3 Analytics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <Wallet className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground mb-4">
              Connect your wallet to view portfolio analytics
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Portfolio Value</p>
                <p className="text-2xl font-bold">${data.totalValue.toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="mt-2 flex items-center gap-1">
              {data.changePercent24h >= 0 ? (
                <TrendingUp className="h-4 w-4 text-green-600" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-600" />
              )}
              <span className={`text-sm font-medium ${data.changePercent24h >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {data.changePercent24h >= 0 ? '+' : ''}{data.changePercent24h}% (${data.change24h.toFixed(2)})
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Chains</p>
                <p className="text-2xl font-bold">{data.chains.length}</p>
              </div>
              <Globe className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="mt-2">
              <p className="text-sm text-muted-foreground">
                Diversified across {data.chains.length} networks
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">7D Transactions</p>
                <p className="text-2xl font-bold">
                  {data.transactions.reduce((sum, tx) => sum + tx.volume, 0)}
                </p>
              </div>
              <Activity className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="mt-2">
              <p className="text-sm text-muted-foreground">
                Avg {(data.transactions.reduce((sum, tx) => sum + tx.volume, 0) / 7).toFixed(1)} per day
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Tabs defaultValue="portfolio" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
            <TabsTrigger value="chains">Chains</TabsTrigger>
            <TabsTrigger value="tokens">Tokens</TabsTrigger>
          </TabsList>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAnalytics}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <TabsContent value="portfolio" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Portfolio Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.transactions}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`$${value.toLocaleString()}`, 'Portfolio Value']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#8884d8" 
                      strokeWidth={2}
                      dot={{ fill: '#8884d8' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Transaction Volume
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.transactions}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value: number) => [`${value}`, 'Transactions']}
                      labelFormatter={(label) => `Date: ${label}`}
                    />
                    <Bar dataKey="volume" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chains" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChartIcon className="w-5 h-5" />
                Chain Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.chains}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percentage }) => `${name}: ${percentage}%`}
                      >
                        {data.chains.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`$${value.toLocaleString()}`, 'Value']} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {data.chains.map((chain, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ backgroundColor: chain.color }}
                        />
                        <div>
                          <p className="font-medium">{chain.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {chain.percentage}% of portfolio
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${chain.value.toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tokens" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Top Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {data.topTokens.map((token, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                        <span className="font-bold text-sm">{token.symbol}</span>
                      </div>
                      <div>
                        <p className="font-medium">{token.name}</p>
                        <p className="text-sm text-muted-foreground">{token.chain}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">${token.value.toLocaleString()}</p>
                      <div className="flex items-center gap-1">
                        {token.change >= 0 ? (
                          <TrendingUp className="h-3 w-3 text-green-600" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-red-600" />
                        )}
                        <span className={`text-sm ${token.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {token.change >= 0 ? '+' : ''}{token.change}%
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};