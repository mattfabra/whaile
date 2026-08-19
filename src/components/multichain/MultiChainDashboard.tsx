import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useMultiChain } from '@/hooks/useMultiChain';
import { TrendingUp, TrendingDown, Wallet, ArrowLeftRight, Activity } from 'lucide-react';
import { CrossChainSwap } from './CrossChainSwap';
import { ChainSelector } from './ChainSelector';
import { Skeleton } from '@/components/ui/skeleton';

export const MultiChainDashboard: React.FC = () => {
  const { getMultiChainPrice, comparePrices, isLoading, isConnected } = useMultiChain();
  const [selectedToken, setSelectedToken] = useState('WETH');
  const [priceComparison, setPriceComparison] = useState<any>(null);

  useEffect(() => {
    if (isConnected) {
      loadPriceData();
    }
  }, [selectedToken, isConnected]);

  const loadPriceData = async () => {
    const comparison = await comparePrices(selectedToken);
    setPriceComparison(comparison);
  };

  if (!isConnected) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Multi-Chain Dashboard</CardTitle>
          <CardDescription>Connect your wallet to access multi-chain features</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Please connect your wallet to continue</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold">Multi-Chain Dashboard</h2>
          <p className="text-muted-foreground">Trade and bridge assets across multiple blockchains</p>
        </div>
        <ChainSelector />
      </div>

      {/* Price Comparison Card */}
      {priceComparison && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              {selectedToken} Price Across Chains
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Highest Price</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold">${priceComparison.highest.price}</p>
                  <Badge variant="secondary">Chain {priceComparison.highest.chainId}</Badge>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Lowest Price</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold">${priceComparison.lowest.price}</p>
                  <Badge variant="secondary">Chain {priceComparison.lowest.chainId}</Badge>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Price Spread</p>
                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold">{priceComparison.spread}%</p>
                  {priceComparison.arbitrageOpportunity && (
                    <Badge variant="default" className="gap-1">
                      <TrendingUp className="h-3 w-3" />
                      Arbitrage
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="swap" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="swap">
            <ArrowLeftRight className="h-4 w-4 mr-2" />
            Cross-Chain Swap
          </TabsTrigger>
          <TabsTrigger value="bridge">Bridge</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="swap" className="space-y-4">
          <CrossChainSwap />
        </TabsContent>

        <TabsContent value="bridge" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Cross-Chain Bridge</CardTitle>
              <CardDescription>Bridge tokens between different blockchains</CardDescription>
            </CardHeader>
            <CardContent>
              <CrossChainSwap isBridgeMode={true} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Total Value Locked</CardTitle>
                <CardDescription>Across all chains</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">$12,345,678</p>
                <p className="text-sm text-muted-foreground mt-2">
                  <span className="text-success inline-flex items-center">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    +12.5%
                  </span>
                  {' '}from last month
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Bridge Volume (24h)</CardTitle>
                <CardDescription>Cross-chain transfers</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">$2,456,789</p>
                <p className="text-sm text-muted-foreground mt-2">
                  <span className="text-destructive inline-flex items-center">
                    <TrendingDown className="h-3 w-3 mr-1" />
                    -3.2%
                  </span>
                  {' '}from yesterday
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
