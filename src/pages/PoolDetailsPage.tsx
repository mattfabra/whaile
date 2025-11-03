import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ExternalLink, Plus, Minus } from "lucide-react";
import { LiquidityPool } from "@/types/contracts";
import { dexService } from "@/services/contracts/dexService";
import { ExplorerService } from "@/services/blockchain/explorerService";
import { useNetwork } from "@/contexts/NetworkContext";
import { Progress } from "@/components/ui/progress";

export default function PoolDetailsPage() {
  const { poolId } = useParams<{ poolId: string }>();
  const navigate = useNavigate();
  const { currentNetworkKey } = useNetwork();
  const [pool, setPool] = useState<LiquidityPool | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPoolDetails();
  }, [poolId]);

  const loadPoolDetails = async () => {
    if (!poolId) return;
    
    setLoading(true);
    try {
      const poolData = await dexService.getPool(poolId);
      setPool(poolData);
    } catch (error) {
      console.error('Error loading pool details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!pool) {
    return (
      <div className="container mx-auto p-6">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Pool not found</p>
            <Button variant="outline" onClick={() => navigate('/dex')} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to DEX
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const token0Amount = parseFloat(pool.reserve0);
  const token1Amount = parseFloat(pool.reserve1);
  const totalValue = token0Amount + token1Amount;
  const token0Percentage = totalValue > 0 ? (token0Amount / totalValue) * 100 : 50;
  const token1Percentage = totalValue > 0 ? (token1Amount / totalValue) * 100 : 50;

  const explorerUrl = pool.id.startsWith('0x') 
    ? ExplorerService.getExplorerUrl(currentNetworkKey, 'address', pool.id)
    : null;

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/dex')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">
              {pool.token0.symbol}/{pool.token1.symbol}
            </h1>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary">{pool.fee}% Fee</Badge>
              {pool.network && (
                <Badge variant="outline">{pool.network}</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate(`/dex?action=add&poolId=${pool.id}`)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Liquidity
          </Button>
          {pool.myLiquidity && parseFloat(pool.myLiquidity) > 0 && (
            <Button variant="outline" onClick={() => navigate(`/dex?action=remove&poolId=${pool.id}`)}>
              <Minus className="mr-2 h-4 w-4" />
              Remove Liquidity
            </Button>
          )}
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Value Locked
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${pool.tvl.toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Volume 24h
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">${pool.volume24h.toLocaleString()}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              APY
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-500">{pool.apy.toFixed(2)}%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Fees 24h
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              ${((pool.volume24h * pool.fee) / 100).toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Pool Composition */}
      <Card>
        <CardHeader>
          <CardTitle>Pool Composition</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{pool.token0.symbol}</span>
              <span className="text-muted-foreground">{token0Percentage.toFixed(2)}%</span>
            </div>
            <Progress value={token0Percentage} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{parseFloat(pool.reserve0).toLocaleString()} {pool.token0.symbol}</span>
              {pool.token0.address && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => {
                    const url = ExplorerService.getExplorerUrl(currentNetworkKey, 'token', pool.token0.address);
                    if (url) window.open(url, '_blank');
                  }}
                >
                  View Token
                  <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{pool.token1.symbol}</span>
              <span className="text-muted-foreground">{token1Percentage.toFixed(2)}%</span>
            </div>
            <Progress value={token1Percentage} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{parseFloat(pool.reserve1).toLocaleString()} {pool.token1.symbol}</span>
              {pool.token1.address && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => {
                    const url = ExplorerService.getExplorerUrl(currentNetworkKey, 'token', pool.token1.address);
                    if (url) window.open(url, '_blank');
                  }}
                >
                  View Token
                  <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          {explorerUrl && (
            <Button
              variant="outline"
              className="w-full"
              onClick={() => window.open(explorerUrl, '_blank')}
            >
              View Pool on {ExplorerService.getExplorerName(currentNetworkKey)}
              <ExternalLink className="ml-2 h-4 w-4" />
            </Button>
          )}
        </CardContent>
      </Card>

      {/* My Position */}
      {pool.myLiquidity && parseFloat(pool.myLiquidity) > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>My Position</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Pool Share</p>
                <p className="text-xl font-bold">{pool.myShare?.toFixed(4)}%</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">LP Tokens</p>
                <p className="text-xl font-bold">{parseFloat(pool.myLiquidity).toFixed(6)}</p>
              </div>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground mb-2">Your Pooled Tokens</p>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>{pool.token0.symbol}</span>
                  <span className="font-medium">
                    {((parseFloat(pool.reserve0) * (pool.myShare || 0)) / 100).toFixed(6)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{pool.token1.symbol}</span>
                  <span className="font-medium">
                    {((parseFloat(pool.reserve1) * (pool.myShare || 0)) / 100).toFixed(6)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
